// The family cloud copy. When a grown-up has signed in on this device, the open learner syncs with
// Cosmos DB through /api: local changes go up from the outbox, and changes from other devices come down.
// Without a sign-in (a local dev server, or offline) the app simply stays local.
import { useEffect, useSyncExternalStore } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { LogEvent } from '@wayfinder/schema';
import { DB, db, forgetDb, learnerDbs, rememberDb, switchDb, type Note } from './db';

import { acceptQuests, useQuestReturn, prepareQuests, questKey, restoreQuests, useQuestStatus, type QuestPull } from './questSync';

export interface Me { userDetails: string; userRoles: string[] }
export interface Learner { id: string; name: string; created: number }
export interface Link { learner: string; since: number }
interface Pull extends QuestPull { events: LogEvent[]; notes: Note[]; gone: string[]; settings: Record<string, unknown> | null; modules?: Record<string, Record<string, unknown>>; since: number; preferenceAcks?:string[] }

/** me: undefined until checked or where there is no sign-in at all; null when signed out. */
interface Status { checked: boolean; me?: Me | null; state: 'idle' | 'syncing' | 'ok' | 'offline' | 'unconfirmed' | 'signed-out' | 'gone'; at?: number }
let status: Status = { checked: false, state: 'idle' };
const subs = new Set<() => void>();
const set = (p: Partial<Status>) => { status = { ...status, ...p }; subs.forEach((f) => f()); };
export const useCloudStatus = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => status);
/** The status right now, for code that has just awaited a sync. */
export const cloudStatus = () => status;
export const isFamily = (me?: Me | null) => !!me?.userRoles?.includes('family');
export const useLink = () => useLiveQuery(async () => ((await db.kv.get('cloud'))?.value as Link | undefined) ?? null, []);

let latestCheck = 0;
export async function checkSignIn() {
  const check = ++latestCheck;
  let me: Me | null | undefined;
  try {
    const r = await fetch('/.auth/me', { cache: 'no-store' });
    me = r.ok && r.headers.get('content-type')?.includes('json') ? ((await r.json()).clientPrincipal ?? null) : undefined;
  } catch { me = undefined; }
  // A slow response from before a reconnect must not undo a newer check.
  if (check === latestCheck) set({ checked: true, me });
}

export class CloudError extends Error { constructor(readonly status: number) { super(`cloud ${status}`); } }
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  // 'manual': an expired sign-in answers with a redirect to Microsoft, which a fetch must not follow.
  const r = await fetch(`/api/${path}`, { ...init, cache: 'no-store', redirect: 'manual', headers: { 'content-type': 'application/json' } });
  if (r.type === 'opaqueredirect' || r.status === 401) throw new CloudError(401);
  if (!r.ok) throw new CloudError(r.status);
  return r.json() as Promise<T>;
}

export const listLearners = () => api<Learner[]>('learners');
/** LTF-51: ask the family API to draw a picture. `day` is his own date, for the daily limit. */
export const drawPicture = (body: { learner: string; ask: string; day: string }) => api<{ svg?: string; refused?: boolean }>('picture', { method: 'POST', body: JSON.stringify(body) });

/**
 * Tie this device's open learner to a cloud learner and queue what should go up:
 * 'new' sends everything, 'join' adds this device's history but keeps the cloud's settings, 'empty' sends nothing.
 */
export async function link(learner: string, mode: 'new' | 'join' | 'empty') {
  await db.transaction('rw', [db.events, db.notes, db.kv, db.outbox], async () => {
    await db.outbox.clear();
    await db.kv.delete(questKey);
    if (mode !== 'empty') {
      const keys = [...(await db.events.toCollection().primaryKeys()).map((k) => `event:${k}`), ...(await db.notes.toCollection().primaryKeys()).map((k) => `note:${k}`)];
      if (mode === 'new') keys.push('settings', ...(await db.kv.where('key').startsWith('settings:').primaryKeys()).map(String));
      await db.outbox.bulkPut(keys.map((key) => ({ key, v: crypto.randomUUID() })));
    }
    await db.kv.put({ key: 'cloud', value: { learner, since: 0 } satisfies Link });
  });
  rememberDb(learner, db.name);
  set({ state: 'idle' });
  await syncNow();
}

export async function createAndLink(name: string) {
  const id = crypto.randomUUID();
  await api('learners', { method: 'POST', body: JSON.stringify({ id, name }) });
  await link(id, 'new');
}

let autoTried = false;
/**
 * A device that already has a learner saves it by itself when nobody is in the cloud copy yet, so there is no one
 * it could be mistaken for. Once anyone is saved, joining or adding stays a grown-up's choice in the Data tab.
 * ponytail: two devices doing this in the same second would make two learners; delete one in the Data tab.
 */
export async function autoSave(name: string) {
  if (autoTried) return;
  autoTried = true;
  try { if (!(await listLearners()).length) await createAndLink(name); } catch { /* offline or not signed in: try on the next start */ }
}

// A pull with no changes is read-only in api/src/store.js. In particular it never
// uploads the current browser's settings, outbox or new, same-named learner.
export const savedCopy = (learner: string) =>
  api<Pull>('sync', { method: 'POST', body: JSON.stringify({ learner, since: 0 }) });

// An old browser may lose the localStorage index while the game databases survive.
// Search only this game's databases and match cloud IDs, never nicknames.
export async function deviceGames() {
  const games: { id: string; name: string; answers: number; learner?: string }[] = [];
  if (!indexedDB.databases) return games;
  for (const { name: id } of await indexedDB.databases()) {
    if (!id || (id !== 'wayfinder' && !/^ltf-[\da-f-]{36}$/i.test(id))) continue;
    const local = new DB(id);
    try {
      const [profile, link] = await local.kv.bulkGet(['settings', 'cloud']);
      const settings = profile?.value as { name: string; onboarded: boolean } | undefined;
      if (!settings?.onboarded) continue;
      const answers = await local.events.where('type').equals('answer').count();
      games.push({ id, name: settings.name, answers, learner: (link?.value as Link | undefined)?.learner });
    } finally { local.close(); }
  }
  return games;
}

export async function openLearner(learner: string, snapshot?: Pull) {
  // A local pointer can outlive IndexedDB. Reuse it only when both the link and
  // settings are still there. A known device keeps its own drafts and pending edits.
  const known = learnerDbs()[learner] ?? (await deviceGames()).find(g => g.learner === learner)?.id;
  if (known) {
    const existing = new DB(known);
    try {
      const [linked, profile] = await existing.kv.bulkGet(['cloud', 'settings']);
      if ((linked?.value as Link)?.learner === learner && (profile?.value as { onboarded?: boolean })?.onboarded) {
        if (snapshot) await existing.kv.put({ key: 'cloud', value: { learner, since: 0 } });
        rememberDb(learner, known);
        return switchDb(known);
      }
    } finally { existing.close(); }
  }
  // Never switch to a blank island if downloading the selected learner failed.
  const copy = snapshot ?? await savedCopy(learner);
  if (!copy.settings?.onboarded) throw new Error('No completed setup was saved for this learner.');
  const name = 'ltf-' + crypto.randomUUID();
  const fresh = new DB(name);
  try {
    await fresh.transaction('rw', [fresh.events, fresh.notes, fresh.kv], async () => {
      await fresh.events.bulkPut(copy.events);
      await fresh.notes.bulkPut(copy.notes);
      await fresh.kv.put({ key: 'settings', value: copy.settings });
      for (const [id, value] of Object.entries(copy.modules ?? {})) await fresh.kv.put({ key: 'settings:' + id, value });
      await restoreQuests(fresh,learner,copy);
      await fresh.kv.put({ key: 'cloud', value: { learner, since: copy.since } satisfies Link });
    });
  } finally { fresh.close(); }
  rememberDb(learner, name);
  switchDb(name);
}

/** A blank database for someone new; onboarding then offers the cloud list again. */
export const startSomeoneNew = () => switchDb(`ltf-${crypto.randomUUID()}`);

export async function deleteEverywhere(learner: string) {
  await api(`learners/${learner}`, { method: 'DELETE' });
}

let running: Promise<void> | null = null;
/** One sync at a time; callers share the run in progress. */
export const syncNow = () => (running ??= run().finally(() => { running = null; }));

async function run() {
  const link = (await db.kv.get('cloud'))?.value as Link | undefined;
  if (!link || !isFamily(status.me)) return;
  set({ state: 'syncing' });
  try {
    for (let round = 0; round < 100; round++) {
      const batch = await prepareQuests(link.learner);
      const box = await db.outbox.limit(1000).toArray();
      const events: LogEvent[] = [], notes: Note[] = [], gone: string[] = [];
      let settings: unknown;
      const modules: Record<string, unknown> = {}; // LTF-39: `settings:<module>` documents
      const edits:{key:string;v:string;changed:string[];values:Record<string,unknown>}[]=[];
      for (const { key, v, changed } of box) {
        const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
        if (kind === 'event') { const e = await db.events.get(id); if (e) events.push(e); }
        else if (kind === 'note') { const n = await db.notes.get(id); if (n) notes.push(n); else gone.push(id); }
        else if (changed && (key==='settings' || kind==='settings')) {
          const prefs = (await db.kv.get(key))?.value as Record<string,unknown> | undefined;
          if (prefs) edits.push({key,v,changed,values:Object.fromEntries(changed.map(k=>[k,prefs[k]]))});
        }
        else if (key === 'settings') settings = (await db.kv.get('settings'))?.value;
        else if (kind === 'settings') { const v = (await db.kv.get(key))?.value; if (v) modules[id] = v; }
      }
      const body = { learner:link.learner, since:batch.full ? 0 : link.since, events, notes, gone, settings, modules,
        ...(edits.length ? { preferenceEdits:edits } : {}) };
      const send = (data:object) => api<Pull>('sync', { method:'POST', body:JSON.stringify(data) });
      let r:Pull;
      try { r = await send(batch.quests.length ? { ...body, quests:batch.quests } : body); }
      catch (error) {
        // A rejected board must not hold back the learner's lessons or builds.
        if (!batch.quests.length || !(error instanceof CloudError) || ![400,413].includes(error.status)) throw error;
        r = await send(body);
      }
      const confirmed = await db.transaction('rw', [db.events, db.notes, db.kv, db.outbox], async () => {
        const current = (await db.kv.get('cloud'))?.value as Link | undefined;
        if (current?.learner !== link.learner) throw new Error('Learner changed');
        let accepted = await acceptQuests(link.learner,batch,r);
        for (const b of box) {
          if ((await db.outbox.get(b.key))?.v !== b.v) continue; // edited again during sync
          if (b.changed && !r.preferenceAcks?.includes(b.v)) { accepted=false; continue; }
          await db.outbox.delete(b.key);
        }
        const pending = new Set(await db.outbox.toCollection().primaryKeys());
        // Write only what is new, so screens do not redraw for nothing. Events never change once written.
        const have = new Set(await db.events.where('id').anyOf(r.events.map((e) => e.id)).primaryKeys());
        await db.events.bulkPut(r.events.filter((e) => !have.has(e.id)));
        for (const n of r.notes) if (!pending.has(`note:${n.id}`) && JSON.stringify(await db.notes.get(n.id)) !== JSON.stringify(n)) await db.notes.put(n);
        await db.notes.bulkDelete(r.gone.filter((id) => !pending.has(`note:${id}`)));
        const cur = (await db.kv.get('settings'))?.value;
        if (r.settings && !pending.has('settings') && JSON.stringify(cur) !== JSON.stringify(r.settings)) await db.kv.put({ key: 'settings', value: r.settings });
        for (const [m, v] of Object.entries(r.modules ?? {})) {
          const key = `settings:${m}`;
          if (!pending.has(key) && JSON.stringify((await db.kv.get(key))?.value) !== JSON.stringify(v)) await db.kv.put({ key, value: v });
        }
        link.since = Math.max(current.since,r.since);
        await db.kv.put({ key:'cloud', value:link });
        return accepted;
      });
      if (!confirmed && (box.length < 1000 || edits.length)) { set({ state:'unconfirmed' }); return; }
      if (box.length < 1000) break;
    }
    set({ state: 'ok', at: Date.now() });
  } catch (e) {
    if (e instanceof CloudError && e.status === 401) set({ state: 'signed-out' });
    else if (e instanceof CloudError && (e.status === 404 || e.status === 403)) {
      // Removed from the cloud (or this account lost access): keep what is on this device, stop syncing it.
      await db.transaction('rw',db.kv,async () => {
        if (((await db.kv.get('cloud'))?.value as Link | undefined)?.learner !== link.learner) return;
        await db.kv.bulkDelete(['cloud',questKey]);
        forgetDb(db.name);
        set({ state:'gone' });
      });
    } else set({ state: 'offline' });
  }
}

/** Runs once in the app shell: checks the sign-in, then syncs on start, every 30 seconds, on reconnect, and soon after a change. */
export function useCloudSync(home:boolean) {
  const s = useCloudStatus();
  const link = useLink();
  const pending = useLiveQuery(() => db.outbox.count(), [], 0);
  const on = isFamily(s.me) && !!link;
  const retryCheck = !!link && s.checked && s.me === undefined;
  const quests = useQuestStatus(link?.learner);
  const needsUpload = !!quests?.pending;
  useQuestReturn(home,link?.learner,on && !!quests?.waiting && !needsUpload);
  useEffect(() => {
    void checkSignIn();
    // A reconnect can beat the response to the last offline write. Wait for
    // that attempt to settle so the retry cannot simply join the old request.
    const online = () => { void Promise.all([running, checkSignIn()]).then(() => syncNow()); };
    const offline = () => set({ state: 'offline' });
    addEventListener('online', online);
    addEventListener('offline', offline);
    return () => {
      removeEventListener('online', online);
      removeEventListener('offline', offline);
    };
  }, []);
  useEffect(() => {
    if (!on && !retryCheck) return;
    if (on) void syncNow();
    // A failed check can leave the device online without ever firing an
    // online event. Only retry an unknown result on an already linked game.
    const refresh = () => {
      if (on) void syncNow();
      else if (document.visibilityState === 'visible' && navigator.onLine) void checkSignIn();
    };
    const t = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 30_000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', refresh); };
  }, [on, retryCheck]);
  useEffect(() => {
    if (!on || s.state === 'syncing' || (!pending && !needsUpload)) return;
    // A move can land while another request is on its way. Drain that
    // change promptly, but leave failures to reconnect or the 30 s retry.
    if (s.state !== 'idle' && s.state !== 'ok') return;
    const t = setTimeout(() => void syncNow(), needsUpload ? 1100 : 3000);
    return () => clearTimeout(t);
  }, [on, pending, needsUpload, s.state]);
  return { ...s, link };
}
