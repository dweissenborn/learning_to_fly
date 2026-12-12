// Progress lives on this device: an append-only event log, a notes store with retention limits, and settings.
// The family outbox carries learning records, notes and settings. Linked side quests use separate receipts.
import Dexie, { type EntityTable } from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import type { LogEvent, Topic } from '@wayfinder/schema';
import { derive, JOURNEY_START, type GateOverride, type JourneyAnchor } from '@wayfinder/engine';
import { cartridges, harbours, validBook, type Game, type GameBook } from './arcade/games';
import { rippleAlbum, rippleKey } from './flight/rippleSave';
import { sealAlbum, sealKey } from './flight/sealSave';
import { passports, replyKeys } from './flight/replies/passport';
import { flagAlbum, flagKey } from './flight/flagSave';
import { moonAlbum, moonKey } from './flight/moonSave';

export type GuideId = 'bolt' | 'rook' | 'moss';
export interface Settings {
  onboarded: boolean;
  name: string;
  guide: GuideId;
  interests: Topic[];
  pin: string;
  theme: 'auto' | 'light' | 'dark' | 'calm' | 'contrast';
  size: 1 | 2 | 3 | 4;
  font: 'atkinson' | 'lexend' | 'system';
  spacing: 'normal' | 'wide';
  motion: 'auto' | 'full' | 'reduced' | 'off';
  sound: boolean;
  readAloud: boolean;
  pictures: boolean;
  voice: string;
  rate: number;
  rewardPace: 'item' | 'step' | 'session';
  yourTurn: 3 | 4 | 5;
  hintDelay: number;
  /** Show the clue at once on a new skill's first guided item (LTF-01). */
  clueFirst: boolean;
  /** LTF-03: who's who dots under pronouns. */
  whosWho?: 'auto' | 'help' | 'off';
  /** LTF-03: names in place of he, she, it and they in level 1 texts (never in N4, which teaches them). */
  namesLevel1?: boolean;
  gate: GateOverride;
  hardThemes: boolean;
  hidden: string[];
  timetable: Record<string, string[]>;
  people: string[];
  todayStage: 0 | 1 | 2 | 3 | 4;
  /** Finished sessions per leg of the journey (3, 5 or 7). */
  legLength: 3 | 5 | 7;
  /** Story setbacks on the journey: storms, blocked paths, broken parts. */
  setbacks: boolean;
  /** The plan he picked at each obstacle, by stop id. */
  journeyChoices: Record<string, number>;
  /** Where he was when the pace last changed. */
  journeyAnchor: JourneyAnchor;
  /** One flawless session (with a new format and a level 3+ text) can master a skill; reviews still check it. */
  fastTrack: boolean;
  /** The calm-down words his school uses, shown with the journey's setbacks so home and school sound the same. */
  resetWords: string;
  /** How many flight-kit pieces he has already been shown, so each one is celebrated once, on any device. */
  kitSeen?: number;
  /** Results of the first half of placement, kept so the scouting trip can be finished later. */
  scout?: { word: number; reading: number; listening: number; grammar?: number };
  /** LTF-20: the island he chose at each fork, and when. */
  routes?: Record<string, { to: string; at: number }>;
  /** LTF-20: forks already checked once for learners who were past them when the routes arrived. */
  forksSeen?: string[];
  /** LTF-30: the koala keeper arc's start was checked once; and where it is anchored after a pace change (in sessions after the eighth koala). */
  arcSeen?: boolean;
  arcAnchor?: JourneyAnchor;
  /** LTF-27: the way home, once he chose it after Opening Day: when (finished sessions), the island he picked on the way, and
   * where it is anchored after a choice or a pace change (in sessions since he set off). */
  homeTrip?: { at: number; island?: string; anchor?: JourneyAnchor };
  /** LTF-27: he chose to stay at the sanctuary for now; the offer stays open. */
  homeStayed?: boolean;
  /** LTF-39: the module he chose last, marked on the picker so one tap starts it. */
  lastModule?: string;
  /** LTF-39: sessions a day across every subject together; unset or 0 is no limit. */
  perDay?: number;
  /** LTF-36: finished sessions when he first came ashore on each island; its areas open with the sessions after that. */
  islandsSeen?: Record<string, number>;
  /** LTF-38: notice answers faster than reading, set them aside, and stop kindly after two in a row. On unless a grown-up turns it off. */
  guessCheck?: boolean;
  /** LTF-38: end sessions on his next first-tap success after this many minutes. Off when unset. */
  endAt?: number;
  /** LTF-49: who "I'm not sure" tells him to ask, for example "Dad". "a grown-up" when unset. */
  helper?: string;
  /** LTF-55: the MORE talking guide on the grown-ups' cards starts open; closing it once keeps it closed. */
  moreGuide?: boolean;
  /** LTF-61 pilot: after a story session he tells one story back from memory. Off until turned on. */
  retell?: boolean;
  /** LTF-57: a grown-up can take a photo cue for Today. Off until turned on. */
  photoCue?: boolean;
  /** LTF-56 trial: the test-flight block in which he chose to keep his supports. */
  testKept?: number;
}

export const DEFAULTS: Settings = {
  onboarded: false, name: '', guide: 'bolt', interests: [], pin: '',
  theme: 'auto', size: 2, font: 'atkinson', spacing: 'normal', motion: 'auto', sound: true,
  readAloud: false, pictures: true, voice: '', rate: 0.9,
  rewardPace: 'item', yourTurn: 4, hintDelay: 8, clueFirst: true, gate: 'auto', hardThemes: false, hidden: [],
  timetable: {}, people: [], todayStage: 0,
  legLength: 5, setbacks: true, journeyChoices: {}, journeyAnchor: JOURNEY_START, fastTrack: true, resetWords: '',
};

export interface Note {
  id: string;
  ts: number;
  kind: 'recount' | 'answer';
  /** About the learner's own life: shown to the adult, kept 30 days unless saved. */
  personal: boolean;
  item?: string;
  title?: string;
  text: string;
  ask?: string[];
  saved?: boolean;
}

/** One local database per learner on this device. 'wayfinder' is the first one, named before the app was called Learning to Fly. */
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window: one learner only */ } },
  remove: (k: string) => { try { localStorage.removeItem(k); } catch { /* storage disabled */ } },
};
export const currentDb = () => store.get('ltf.db') ?? 'wayfinder';
/** Which local database holds each cloud learner. */
export const learnerDbs = (): Record<string, string> => { try { return JSON.parse(store.get('ltf.dbs') ?? '{}'); } catch { return {}; } };
export const rememberDb = (learner: string, name: string) => store.set('ltf.dbs', JSON.stringify({ ...learnerDbs(), [learner]: name }));
export const forgetDb = (name: string) => store.set('ltf.dbs', JSON.stringify(Object.fromEntries(Object.entries(learnerDbs()).filter(([, n]) => n !== name))));
/** Open another learner's database. The page reloads so every screen starts clean. */
export const switchDb = (name: string) => {
  store.set('ltf.db', name);
  if (currentDb() !== name) throw new Error('This browser could not remember the learner.');
  if (new URLSearchParams(location.search).has('recover')) location.replace('/');
  else location.reload();
};

export class DB extends Dexie {
  events!: EntityTable<LogEvent, 'id'>;
  notes!: EntityTable<Note, 'id'>;
  kv!: EntityTable<{ key: string; value: unknown }, 'key'>;
  /** Local changes not yet in the cloud copy: 'event:<id>', 'note:<id>' or 'settings'. v changes on every edit. */
  outbox!: EntityTable<{ key: string; v: string; changed?:string[] }, 'key'>;
  /** LTF-57: photo cues for Today. This device only: never queued for the cloud, never exported, deleted after 7 days. */
  photos!: EntityTable<{ id: string; ts: number; blob: Blob }, 'id'>;
  constructor(name = currentDb()) {
    super(name);
    this.version(1).stores({ events: 'id, ts, type', notes: 'id, ts', kv: 'key' });
    this.version(2).stores({ outbox: 'key' });
    this.version(3).stores({ photos: 'id, ts' });
  }
}
export const db = new DB();
// Interrupted board writes only. Use this tab's open database even if a
// different tab has since switched the device to another learner.
export const flightCheckpoint = 'ltf.flight.' + db.name;
export const arcadeCheckpoint = (id: string, game: Game) => `ltf.arcade.${db.name}.${id}.${game}`;
const albums = { [rippleKey]: rippleAlbum, [moonKey]: moonAlbum, [flagKey]: flagAlbum, [sealKey]: sealAlbum,
  [replyKeys.zig]:passports.zig, [replyKeys.flick]:passports.flick,
  [replyKeys.rusty]:passports.rusty, [replyKeys.fern]:passports.fern,
};
export const islandPrefixes = {
  [replyKeys.zig]: `ltf.reply-zig.${db.name}.`, [replyKeys.flick]: `ltf.reply-flick.${db.name}.`,
  [replyKeys.rusty]: `ltf.reply-rusty.${db.name}.`, [replyKeys.fern]: `ltf.reply-fern.${db.name}.`,
  [sealKey]: `ltf.seal.${db.name}.`,
  [rippleKey]: `ltf.ripple.${db.name}.`, [moonKey]: `ltf.moon.${db.name}.`, [flagKey]: `ltf.flag.${db.name}.`,
};
export function islandCheckpoints(prefix: string) {
  try { return Object.keys(localStorage).filter(key => key.startsWith(prefix)); }
  catch { return []; }
}

const mark = (keys: string[]) => db.outbox.bulkPut(keys.map((key) => ({ key, v: crypto.randomUUID() })));
type NewEvent = LogEvent extends infer E ? (E extends LogEvent ? Omit<E, 'id' | 'ts'> : never) : never;
const record = (e: NewEvent, id: string) => db.transaction('rw', db.events, db.outbox, async () => {
  if (await db.events.get(id)) return;
  await db.events.add({ ...e, id, ts: Date.now() } as LogEvent);
  await mark([`event:${id}`]);
});
export const log = (e: NewEvent) => record(e, e.type === 'session' && e.action !== 'stop' ? e.session + '-' + e.action : crypto.randomUUID());
// A second tab or an old reward bookmark can try to place the same prize.
// The event and its outbox entry commit together, once per completed session.
export const buildId = (session: string) => session + '-world';
export const saveBuild = (session: string, e: Extract<NewEvent, { type: 'world' }>) => record(e, buildId(session));
export const addNote = (n: Omit<Note, 'id' | 'ts'>) => db.transaction('rw', db.notes, db.outbox, async () => {
  const id = await db.notes.add({ ...n, id: crypto.randomUUID(), ts: Date.now() });
  await mark([`note:${id}`]);
});
export const saveRecount = (id: string, note: Omit<Note, 'id' | 'ts'>, event: Extract<NewEvent, { type: 'recount' }>) =>
  db.transaction('rw', [db.notes, db.events, db.kv, db.outbox], async () => {
    if (await db.events.get(id)) return;
    const ts = Date.now();
    await db.notes.add({ ...note, id, ts });
    await db.events.add({ ...event, id, ts });
    await db.kv.delete('bookmark:today');
    await mark(['note:' + id, 'event:' + id]);
  });
export const updateNote = (id: string, patch: Partial<Note>) => db.transaction('rw', db.notes, db.outbox, async () => { await db.notes.update(id, patch); await mark([`note:${id}`]); });
export const deleteNote = (id: string) => db.transaction('rw', db.notes, db.outbox, async () => { await db.notes.delete(id); await mark([`note:${id}`]); });
// Keep a small list of changed fields in the same transaction. Old queued
// rows, explicit file restores and brand-new profiles still send a full copy.
const updatePreferences = (key:string,patch:object) => db.transaction('rw', db.kv, db.outbox, async () => {
  const cur = (await db.kv.get(key))?.value as Record<string, unknown> | undefined;
  const prior = await db.outbox.get(key);
  await db.kv.put({ key, value: { ...cur, ...patch } });
  if ((prior && !prior.changed) || (key==='settings' && !cur?.onboarded)) return mark([key]);
  const changed=[...new Set([...(prior?.changed??[]),...Object.keys(patch)])];
  await db.outbox.put({key,v:crypto.randomUUID(),changed});
});
export const saveModuleSettings = (module:string,patch:Record<string,unknown>) => updatePreferences('settings:'+module,patch);
export const useModuleSettings = <T,>(module: string) => useLiveQuery(async () => ((await db.kv.get(`settings:${module}`))?.value ?? {}) as T, [module]);
/** Every module's own settings document, by module id. */
export const useAllModuleSettings = () => useLiveQuery(async () => Object.fromEntries((await db.kv.where('key').startsWith('settings:').toArray()).map((r) => [r.key.slice('settings:'.length), r.value as Record<string, unknown>])), []);
export const saveSettings = (patch:Partial<Settings>) => updatePreferences('settings',patch);

// The settings and event live queries can refresh in either order on a
// restore or cloud pull. Recheck the rare automatic journey writes against
// one committed snapshot, protected from a concurrent import until we finish.
export function saveJourneyMilestones(changes: (s: Settings, p: ReturnType<typeof derive>) => Partial<Settings> | null) {
  return db.transaction('rw', [db.kv, db.events, db.outbox], async () => {
    const current = (await db.kv.get('settings'))?.value as Settings | undefined;
    if (!current?.onboarded) return;
    const settings = { ...DEFAULTS, ...current };
    const progress = derive(await db.events.orderBy('ts').toArray(), { fastTrack: settings.fastTrack });
    const patch = changes(settings, progress);
    if (patch) await saveSettings(patch);
  });
}

export function expiredBookmark(key: string, ts: number, now = Date.now()) {
  return (key === 'bookmark:today' || key === 'bookmark:reading-answer') && now - ts > 30 * 86_400_000;
}

/** Retention from the plan: open-answer text 90 days, personal text 30 days, unless an adult saved it. */
export async function applyRetention(now = Date.now()) {
  const day = 86_400_000;
  await db.transaction('rw', db.notes, db.outbox, async () => {
    const old = await db.notes.filter((n) => !n.saved && now - n.ts > (n.personal ? 30 : 90) * day).primaryKeys();
    await db.notes.bulkDelete(old);
    await mark(old.map((id) => `note:${id}`));
  });
  await db.kv.where('key').startsWith('bookmark:').filter(row => expiredBookmark(row.key, (row.value as { ts: number }).ts, now)).delete();
  await db.photos.where('ts').below(now - 7 * day).delete(); // LTF-57: photo cues last 7 days
}

export function useSettings(): Settings | undefined {
  const row = useLiveQuery(async () => (await db.kv.get('settings')) ?? null, []); // null: no settings yet; undefined: still loading
  return useMemo(() => (row === undefined ? undefined : { ...DEFAULTS, ...((row?.value ?? {}) as Partial<Settings>) }), [row]);
}
export const useEvents = () => useLiveQuery(() => db.events.orderBy('ts').toArray(), [], undefined);
export function useProgress(events: LogEvent[] | undefined, fastTrack = true) {
  return useMemo(() => derive(events ?? [], { fastTrack }), [events, fastTrack]);
}
export const useNotes = () => useLiveQuery(() => db.notes.orderBy('ts').reverse().toArray(), [], [] as Note[]);

type GameRow = { key: string; value: unknown };
type Backup = { app?: string; version?: number; events?: LogEvent[]; notes?: Note[]; settings?: Partial<Settings>; game?: GameRow[] };

// A grown-up can explicitly include unfinished writing and game boards in a private file.
// Keep photo cues, account links, server cursors and the outbound sync queue out of the file.
function portable(row: GameRow) {
  if (!row) return false;
  const { key, value } = row;
  if (typeof key !== 'string' || !value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (Object.hasOwn(albums,key)) return albums[key as keyof typeof albums].valid(value);
  if (key.startsWith('bookmark:')) {
    const b = value as { page: string; ts: number; fields: { book?: unknown } };
    if (key.startsWith('bookmark:arcade-') && !validBook(key.slice('bookmark:arcade-'.length), b.fields?.book)) return false;
    return typeof b.page === 'string' && Number.isFinite(b.ts) && !!b.fields && typeof b.fields === 'object' && !expiredBookmark(key, b.ts);
  }
  return key === 'flight' || /^(settings|reward):[a-z0-9-]+$/.test(key);
}
// IndexedDB keeps sets of tried answers and locked tiles as Sets. Plain JSON loses them.
const saveSets = (_k: string, v: unknown) => v instanceof Set ? { $ltfSet: [...v] } : v;
const readSets = (_k: string, v: unknown) =>
  v && typeof v === 'object' && '$ltfSet' in v && Array.isArray(v.$ltfSet) && Object.keys(v).length === 1 ? new Set(v.$ltfSet) : v;
export async function backupFile(game: boolean) {
  return JSON.stringify(await exportAll(game), saveSets, 2);
}
export function readBackup(file: string): Backup {
  return JSON.parse(file, readSets);
}

const answerKeys = ['bookmark:reading-answer', 'bookmark:math-answer'];
const answerCheckpoint = (key: string) => `ltf.pending.${db.name}.${key}`;
type AnswerPage = { page: string; ts: number; fields: Record<string, unknown> };

// A reload can interrupt IndexedDB after he sees his choice. Keep only the
// pending controls for this learner. Private writing stays in IndexedDB.
export async function writeBookmark(key: string, value: AnswerPage) {
  if (!answerKeys.includes(key)) return db.kv.put({ key, value });
  const pending = answerCheckpoint(key);
  const { 'ItemView.note': _note, ...fields } = value.fields;
  const raw = JSON.stringify({ ...value, fields }, saveSets);
  store.set(pending, raw);
  await db.kv.put({ key, value });
  if (store.get(pending) === raw) store.remove(pending);
}

export function recoverAnswers() {
  for (const key of answerKeys) {
    const pending = answerCheckpoint(key);
    const raw = store.get(pending);
    if (!raw) continue;
    void db.transaction('rw', db.kv, async () => {
      if (store.get(pending) !== raw) return;
      let value: AnswerPage;
      try { value = JSON.parse(raw, readSets); } catch { return; }
      if (!portable({ key, value })) return;
      const saved = (await db.kv.get(key))?.value as AnswerPage | undefined;
      if (saved && (saved.ts >= value.ts || saved.page !== value.page)) return;
      await db.kv.put({ key, value: { ...value, fields: { ...saved?.fields, ...value.fields } } });
    }).then(() => {
      if (store.get(pending) === raw) store.remove(pending);
    }).catch(() => { /* Retry next launch if IndexedDB is temporarily unavailable. */ });
  }
}

export function exportAll(includeGame = false) {
  return db.transaction('r', [db.events, db.notes, db.kv], async () => {
    const { pin: _pin, ...settings } = (await db.kv.get('settings'))?.value as Partial<Settings> ?? {};
    return {
      app: 'wayfinder', version: includeGame ? 2 : 1, exported: new Date().toISOString(),
      events: await db.events.toArray(), notes: await db.notes.toArray(), settings,
      ...(includeGame ? { game: (await db.kv.toArray()).filter(portable) } : {}),
    };
  });
}

// Earlier builds created an empty mail board on Home. A restore can fill it.
function unusedBoard(row: GameRow) {
  if (row.key !== 'bookmark:airmail') return false;
  const fields = (row.value as { fields?: { mail?: { packed: number; next: number; stamps: string[]; here?: string }; stars?: unknown } })?.fields;
  const mail = fields?.mail;
  return mail?.next === 0 && !mail.here && !mail.packed && !mail.stamps?.length && !fields?.stars;
}

// Stamps and sketch pages are collections. Bringing back a missing page must
// leave the current ending (last page), active clue and packed mail alone.
function restoreCollections(local: GameRow, file: GameRow) {
  if (Object.hasOwn(albums,local.key)) {
    const album = albums[local.key as keyof typeof albums];
    const value = album.restore(local.value, file.value);
    if (value !== local.value) return { key: local.key, value };
    return;
  }
  const arcade = local.key.startsWith('bookmark:arcade-');
  if (!arcade && local.key !== 'bookmark:airmail' && !local.key.startsWith('bookmark:animal-')) return;
  type Page = { ts: number; fields: { book?: Record<string, unknown>; mail?: Record<string, unknown>; stars?: Record<string, unknown>; tune?: string[] } };
  const current = local.value as Page, incoming = file.value as Page;
  const fields = { ...current.fields };
  let changed = false;
  function collect(board: 'book' | 'mail' | 'stars', key: string, allowed: readonly unknown[]) {
    const have = fields[board]?.[key], saved = incoming.fields[board]?.[key];
    if (!Array.isArray(have) || !Array.isArray(saved)) return;
    const extra = [...new Set(saved)].filter(x => allowed.includes(x) && !have.includes(x));
    if (!extra.length) return;
    fields[board] = { ...fields[board], [key]: [...extra, ...have] };
    changed = true;
  }
  if (local.key === 'bookmark:airmail') {
    collect('mail', 'stamps', ['reading', 'math', 'story', 'today']);
    collect('stars', 'finished', ['song', 'mist', 'tree', 'arch', 'shell']);
    if (!fields.stars && incoming.fields.stars) { fields.stars = incoming.fields.stars; changed = true; }
    if (!fields.tune && Array.isArray(incoming.fields.tune)) { fields.tune = incoming.fields.tune; changed = true; }
  } else if (arcade) {
    // Each cartridge has its own place. A new maze here must not prevent a
    // tower or a completed patch from coming back from another device.
    collect('book', 'patches', cartridges);
    collect('book', 'stars', cartridges);
    const games = { ...fields.book?.games as GameBook['games'] };
    const saved = incoming.fields.book?.games as GameBook['games'] | undefined;
    for (const key of cartridges) {
      const active = games[key], other = saved?.[key];
      if (other?.game === key && (!active || (active.won && other.round > active.round))) {
        games[key] = other;
        changed = true;
      }
    }
    if (changed) fields.book = { ...fields.book, games };
  } else collect('book', 'sketches', [0, 1, 2, 3]);
  if (changed) return { key: local.key, value: { ...current, ts: Date.now(), fields } };
}

// Decide once for the flight AND its answer pages. Bookmarks sort before
// the flight in an export, and a finished lesson can leave a stale resume row.
async function flightToRestore(rows: GameRow[]) {
  const file = rows.find(row => row?.key === 'flight' && portable(row))?.value as { sid?: string } | undefined;
  if (!file?.sid) return;
  const local = (await db.kv.get('flight'))?.value as { sid?: string } | undefined;
  const sessions = await db.events.where('type').equals('session').toArray();
  const done = (sid: string) => sessions.some(e => e.type === 'session' && e.session === sid && e.action === 'finish');
  if (!done(file.sid) && (!local?.sid || done(local.sid))) return file.sid;
}

export async function importAll(data: Backup, usePreferences = false) {
  if (data.app !== 'wayfinder' || !Array.isArray(data.events)) throw new Error('This file is not a Learning to Fly export.');
  if (data.version !== undefined && ![1, 2].includes(data.version)) throw new Error('This backup needs a different version of Learning to Fly.');
  const game = data.version === 2;
  if (game && (!Array.isArray(data.game) || !Array.isArray(data.notes))) throw new Error('This game backup is incomplete.');
  const events = data.events;
  return db.transaction('rw', [db.events, db.notes, db.kv, db.outbox], async () => {
    // Preserve existing records and edited notes on a game restore, including pending deletions.
    const existing = game ? new Set(await db.events.toCollection().primaryKeys()) : new Set<string>();
    const add = events.filter(e => !existing.has(e.id));
    await db.events.bulkPut(add);
    await mark(add.map(e => 'event:' + e.id));
    if (Array.isArray(data.notes)) {
      const have = game ? new Set(await db.notes.toCollection().primaryKeys()) : new Set<string>();
      const pending = game ? new Set(await db.outbox.toCollection().primaryKeys()) : new Set<string>();
      const notes = data.notes.filter(n => !have.has(n.id) && !pending.has('note:' + n.id));
      await db.notes.bulkPut(notes);
      await mark(notes.map(n => 'note:' + n.id));
    }
    const current = (await db.kv.get('settings'))?.value as Partial<Settings> | undefined;
    if (data.settings && (usePreferences || !current)) {
      const restored = { ...DEFAULTS, ...data.settings, pin: current?.pin ?? '' };
      if (current?.name) restored.name = current.name;
      await db.kv.put({ key: 'settings', value: restored });
      await mark(['settings']);
    }
    let kept = 0, skipped = 0;
    const flight = game ? await flightToRestore(data.game!) : undefined;
    if (game) for (const row of data.game!) {
      if (!portable(row)) { skipped++; continue; }
      // An older file can still be waiting for a choice he already made.
      if (row.key.startsWith('reward:') || row.key.startsWith('bookmark:reward-')) {
        const claim = row.value as { sid?: string; page?: string };
        const sid = claim.sid ?? claim.page;
        if (sid && (await db.events.get(buildId(sid)))?.type === 'world') continue;
      }
      const local = await db.kv.get(row.key);
      if (row.key === 'flight' && !flight) { if (local) kept++; continue; }
      const restoring = flight && (row.key === 'flight' ||
        (row.key === 'bookmark:reading-answer' || row.key === 'bookmark:reading-word') && (row.value as { page: string }).page.startsWith(flight));
      if (local && !restoring && !unusedBoard(local)) {
        const combined = restoreCollections(local, row);
        if (combined) await db.kv.put(combined);
        kept++;
        continue;
      }
      await db.kv.put({ key: row.key, value: row.value });
      if (row.key.startsWith('settings:')) await mark([row.key]);
    }
    return { kept, skipped };
  });
}
/** Clears this device only. The cloud copy, if any, stays until it is deleted there. */
export const wipeAll = async () => {
  await db.transaction('rw', [db.events, db.notes, db.kv, db.outbox, db.photos], async () => {
    await db.events.clear(); await db.notes.clear(); await db.kv.clear(); await db.outbox.clear(); await db.photos.clear();
  });
  for (const key of answerKeys) store.remove(answerCheckpoint(key));
  for (const prefix of Object.values(islandPrefixes)) for (const key of islandCheckpoints(prefix)) store.remove(key);
  try {
    localStorage.removeItem(flightCheckpoint);
    for (const id of harbours) for (const game of cartridges) localStorage.removeItem(arcadeCheckpoint(id,game));
  } catch { /* storage may be disabled */ }
  forgetDb(db.name);
};
