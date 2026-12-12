// The game boards themselves are the durable queue. A separate receipt lives
// in this learner's database, so a pre-upgrade tab cannot acknowledge a move
// that it never sent. No outbox entry or setting belongs in a board snapshot.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type DB } from './db';
import type { ModuleManifest } from './host';
import { combine, differentArrangements, gameTime, isVoyage, project, questNames, type Board } from './questBoards';
import { refreshQuestPages } from './Bookmark';

type Ack = { device:string; revision:number; name:string };
type Move = Ack & { value:Board; played?:number };
export type QuestPull = { quests?: Move[]; questAcks?: Ack[] };
type Receipt = { serial:string; revision:number; pending:boolean; played?:number };
type Ledger = {
  learner:string; device:string; seq:number; ready:boolean; catalog?:string;
  saved:Record<string,Receipt>; received:Record<string,number>; waiting:Move[];
};
export const questKey = 'quest-sync';
const keys = new Set(questNames.map(name=>'bookmark:'+name));
// A previous game may have safely skipped an unknown board and still advanced
// the family cursor. On first supporting that board, fetch its earlier turns.
const catalog = [...questNames].sort().join(',');
// The extensions import SaveMenu from the host. Resolve their save hook
// at startup, after all manifests have loaded, to avoid an import cycle.
let story:ModuleManifest['questFields'];
export function registerQuestFields(modules:readonly ModuleManifest[]) {
  story = modules.find(m=>m.questFields)?.questFields;
}
const serial = (value:unknown) => JSON.stringify(value);
const newLedger = (learner:string): Ledger => ({
  learner, device:crypto.randomUUID(), seq:0, ready:false, saved:{}, received:{}, waiting:[],
});
async function ledgerFor(base:DB, learner:string) {
  const ledger = (await base.kv.get(questKey))?.value as Ledger | undefined;
  return ledger?.learner === learner ? ledger : undefined;
}
async function localBoards(base:DB) {
  // Fetch the bookmark range in one read. Individual IndexedDB gets can
  // outlast a quick visit home on WebKit. Only game keys enter projection.
  const rows = await base.kv.where('key').startsWith('bookmark:').toArray();
  const shelf = rows.find(row=>row.key==='bookmark:story-shelf')?.value as Board | undefined;
  const boards = new Map<string,Board>();
  const unreadable = new Set<string>();
  for (const row of rows) {
    if (!keys.has(row.key)) continue;
    const name = row.key.slice('bookmark:'.length);
    const value = project(name,row.value,story,shelf?.fields);
    if (value) boards.set(name,value);
    else if (name !== 'airmail' && !isVoyage(name)) unreadable.add(name);
  }
  return { boards, unreadable };
}
function changes(boards:Map<string,Board>, ledger?:Ledger) {
  const dirty = new Set<string>();
  for (const [name,value] of boards) {
    const receipt = ledger?.saved[name];
    if (!receipt || receipt.pending || receipt.serial !== serial(value)) dirty.add(name);
  }
  return dirty;
}
export async function questStatus(learner:string) {
  const [ledger,{ boards,unreadable }] = await Promise.all([ledgerFor(db,learner),localBoards(db)]);
  const pending = changes(boards,ledger).size;
  return { pending, saved:boards.size - pending, waiting:ledger?.waiting.length ?? 0, unreadable:unreadable.size };
}
export function useQuestStatus(learner?:string) {
  return useLiveQuery(() => learner ? questStatus(learner) : null, [learner]);
}

// Reserve the revision before sending. If the response gets lost we send
// the same revision again. A later edit gets a new number even within one ms.
export function prepareQuests(learner:string) {
  return db.transaction('rw',db.kv,async () => {
    const link = (await db.kv.get('cloud'))?.value as { learner:string } | undefined;
    if (link?.learner !== learner) throw new Error('Learner changed');
    const prior = await ledgerFor(db,learner);
    const ledger = prior ?? newLedger(learner);
    const { boards } = await localBoards(db);
    const dirty = changes(boards,ledger);
    const pair = [...dirty].some(isVoyage);
    const quests:Move[] = [];
    let changed = !prior;
    for (const [name,value] of boards) {
      if (!dirty.has(name) && !(pair && isVoyage(name))) continue;
      let item = ledger.saved[name];
      if (!item?.pending || item.serial !== serial(value)) {
        item = ledger.saved[name] = { revision:++ledger.seq, serial:serial(value), pending:true, played:gameTime(value,item) };
        changed = true;
      }
      quests.push({ device:ledger.device, name, revision:item.revision, value, played:item.played });
    }
    if (changed) await db.kv.put({key:questKey,value:ledger});
    return { quests, full:!ledger.ready || ledger.catalog !== catalog, device:ledger.device };
  });
}

const moveKey = (m:Ack) => m.device + ':' + m.name;
// Retain other devices' changes before advancing the server cursor. If the
// player is midway through a game we can safely leave those changes here.
function receive(ledger:Ledger, pull:QuestPull, full:boolean) {
  if (!Array.isArray(pull.quests)) return;
  ledger.ready = true;
  if (full) ledger.catalog = catalog;
  const waiting = new Map(ledger.waiting.map(m=>[moveKey(m),m]));
  for (const move of pull.quests) {
    if (!move || !questNames.includes(move.name) || typeof move.device !== 'string' ||
        !Number.isSafeInteger(move.revision) || move.revision < 1 ||
        (move.device === ledger.device && ledger.saved[move.name])) continue;
    const key = moveKey(move);
    if ((ledger.received[key] ?? 0) >= move.revision) continue;
    ledger.received[key] = move.revision;
    waiting.set(key,move);
  }
  ledger.waiting = [...waiting.values()];
}

// Inside the same transaction as the family sync cursor. The response can
// acknowledge its own version only, never a subsequent edit in a second tab.
export async function acceptQuests(learner:string, batch:Awaited<ReturnType<typeof prepareQuests>>, pull:QuestPull) {
  const ledger = await ledgerFor(db,learner);
  if (ledger?.device !== batch.device) throw new Error('Family link changed');
  const before = serial(ledger);
  let confirmed = true;
  for (const q of batch.quests) {
    const item = ledger.saved[q.name];
    if (!item || item.revision !== q.revision) continue;
    if (pull.questAcks?.some(a=>a.device === q.device && a.name === q.name && a.revision === q.revision))
      item.pending = false;
    else confirmed = false;
  }
  receive(ledger,pull,batch.full);
  if (before !== serial(ledger)) await db.kv.put({key:questKey,value:ledger});
  return confirmed;
}

function mergeRemote(boards: Map<string,Board>, ledger:Ledger, unreadable:Set<string>) {
  // Rebuild route references against the original device's shelf before
  // joining albums. An ordinal in one family's log can mean a different trip
  // on another device.
  const moves=ledger.waiting;
  const shelves = new Map(moves.filter(m=>m.name === 'story-shelf').map(m=>[m.device,m.value?.fields]));
  const changed = new Map<string,Board>();
  for (const move of moves) {
    const { name, value, device } = move;
    const incoming = project(name,value,story,shelves.get(device));
    if (!incoming || unreadable.has(name)) continue;
    const current = boards.get(name);
    const localTime=ledger.saved[name]?.played ?? current?.ts ?? 0;
    const remoteTime=move.played!==undefined && Number.isSafeInteger(move.played) && move.played>=0 ? move.played : incoming.ts;
    const newer=current && (remoteTime===localTime || differentArrangements(name,current,incoming))
      ? incoming.ts>current.ts : remoteTime>localTime;
    const next = !current ? incoming : newer
      ? combine(name,incoming,current,story) : combine(name,current,incoming,story);
    if (!current || serial(current) !== serial(next)) {
      boards.set(name,next);
      changed.set('bookmark:'+name,next);
    }
    ledger.saved[name] = { revision:ledger.saved[name]?.revision ?? 0, serial:serial(next), pending:false,
      played:Math.max(localTime,remoteTime) };
  }
  return changed;
}

async function settle(base:DB, ledger:Ledger, boards:Map<string,Board>, unreadable:Set<string>) {
  const changed = mergeRemote(boards,ledger,unreadable);
  for (const [key,value] of changed) {
    await base.kv.put({key,value});
  }
  ledger.waiting = [];
  await base.kv.put({key:questKey,value:ledger});
  return changed;
}

async function applyWaiting(learner:string, atHome:()=>boolean) {
  const changed = await db.transaction('rw',db.kv,async () => {
    const ledger = await ledgerFor(db,learner);
    if (!ledger?.waiting.length) return;
    const { boards,unreadable } = await localBoards(db);
    if (!atHome() || changes(boards,ledger).size) return;
    return settle(db,ledger,boards,unreadable);
  });
  if (changed?.size) refreshQuestPages(changed);
}

// A Home tab and a game tab share the same IndexedDB. Hold a shared lock
// while playing. Home only takes an exclusive lock if nobody is playing,
// never queuing in front of a new game. Closing a tab releases its lock.
const lockName = 'ltf-quests:' + db.name;
export function useQuestReturn(home:boolean, learner:string | undefined, ready:boolean) {
  const released = useRef<Promise<void>>(Promise.resolve());
  const safe = useRef(home);
  safe.current = home;
  useLayoutEffect(() => {
    if (home || !navigator.locks) return;
    let release:()=>void;
    const playing = new Promise<void>(done=>{release=done;});
    released.current = navigator.locks.request(lockName,{mode:'shared'},()=>playing);
    return () => release();
  },[home]);
  useEffect(() => {
    if (!home || !learner || !ready) return;
    let cancelled = false, retry = 0, delay = 32;
    const atHome = () => !cancelled && safe.current && document.visibilityState === 'visible' && document.hasFocus();
    const apply = async () => {
      window.clearTimeout(retry);
      if (!atHome()) return;
      try {
        if (!navigator.locks) return await applyWaiting(learner,atHome);
        // A player can tap Fly the mail immediately after reaching Home.
        // Wait for this tab's shared lock to actually leave the lock manager.
        await released.current;
        if (!atHome()) return;
        await navigator.locks.request(lockName,{ifAvailable:true},async lock => {
          if (lock) await applyWaiting(learner,atHome);
          else if (atHome()) {
            retry = window.setTimeout(apply,delay);
            delay = Math.min(2000,delay * 2);
          }
        });
      } catch {
        // Keep the pending moves and receipts together for the next attempt.
        if (atHome()) retry = window.setTimeout(apply,30000);
      }
    };
    void apply();
    addEventListener('focus',apply);
    document.addEventListener('visibilitychange',apply);
    return () => {
      cancelled = true;
      window.clearTimeout(retry);
      removeEventListener('focus',apply);
      document.removeEventListener('visibilitychange',apply);
    };
  },[home,learner,ready]);
}

// The new database is populated, including its receipts, before switching
// learners. A restored device has a new writer ID and uploads nothing on open.
export async function restoreQuests(base:DB, learner:string, pull:QuestPull) {
  const ledger = newLedger(learner);
  receive(ledger,pull,true);
  await settle(base,ledger,new Map(),new Set());
}
