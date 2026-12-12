import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { db, expiredBookmark, flightCheckpoint, writeBookmark } from './db';

interface Page { page: string; fields: Record<string, unknown>; ts: number }
interface Store { fields: Page['fields']; save: () => void; forget: () => void }
const Context = createContext<Store | null>(null);

// Read once per learner (changing learners reloads the app). Later question changes can draw their controls
// in the same render as the question, including a return to partially filled answer boxes.
const pages = new Map<string, Page>();
const writers = new Map<string, Store>();
// IndexedDB commits can be interrupted by closing the tab on the very last frame.
// Keep only the pending flight board until its write completes. Arcade moves
// and lesson choices have separate checkpoints in arcade/book.ts and db.ts.
const mailKey = 'bookmark:airmail';
const refreshers = new Map<string, () => void>();
function receiveFlight(raw: string | null) {
  if (!raw) return;
  try {
    const board = JSON.parse(raw) as Page;
    if (board.page !== '' || !board.fields?.mail || !Number.isFinite(board.ts) ||
        board.ts <= (pages.get(mailKey)?.ts ?? 0)) return;
    pages.set(mailKey, board);
    refreshers.get(mailKey)?.();
  } catch { /* Interrupted or inaccessible checkpoint. Keep the IndexedDB copy. */ }
}
function checkFlight() {
  try { receiveFlight(localStorage.getItem(flightCheckpoint)); } catch { /* private browsing */ }
}
if (typeof window !== 'undefined') window.addEventListener('storage', e => {
  if (e.key === flightCheckpoint) receiveFlight(e.newValue);
});
async function writeFlight(value: Page) {
  const raw = JSON.stringify(value);
  try { localStorage.setItem(flightCheckpoint, raw); } catch { /* IndexedDB still works */ }
  await db.kv.put({ key: mailKey, value });
  try {
    if (localStorage.getItem(flightCheckpoint) === raw) localStorage.removeItem(flightCheckpoint);
  } catch { /* private browsing */ }
}
let ready: Promise<void> | undefined;
let loaded = false;
export function loadBookmarks() {
  return ready ??= db.kv.where('key').startsWith('bookmark:').toArray().then(rows => {
    for (const row of rows) {
      if (!pages.has(row.key) || pages.get(row.key)!.ts < (row.value as Page).ts) pages.set(row.key, row.value as Page);
    }
    const stored = pages.get(mailKey);
    checkFlight();
    const recovered = pages.get(mailKey);
    if (recovered && recovered !== stored) void writeFlight(recovered);
    loaded = true;
  });
}

// Called from the grown-ups' data screen, where no game board is mounted.
export function reloadBookmarks() {
  ready = undefined;
  loaded = false;
  pages.clear();
  return loadBookmarks();
}

// A family pull never invalidates live lesson controls. Update only the
// side quests we actually merged while the island map was open.
const arrivals = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
  ? new BroadcastChannel('ltf-arrivals:' + db.name) : undefined;
function updatePages(changes: Map<string, Page>) {
  for (const [key, board] of changes) {
    if ((pages.get(key)?.ts ?? 0) > board.ts) continue;
    pages.set(key, board);
    refreshers.get(key)?.();
  }
}
if (arrivals) arrivals.onmessage = async ({data}) => {
  // Pass only the changed keys between tabs. Re-read committed values.
  if (!Array.isArray(data) || !data.every(k => typeof k === 'string' && k.startsWith('bookmark:'))) return;
  const rows = await db.kv.bulkGet(data);
  updatePages(new Map(rows.flatMap(row=>row ? [[row.key,row.value as Page]] : [])));
};
export function refreshQuestPages(changes: Map<string, Page>) {
  updatePages(changes);
  arrivals?.postMessage([...changes.keys()]);
}

/** One current page per activity or question. Only named side quests have a cloud projection. */
export function Bookmark({ name, page = '', children }: { name: string; page?: string; children: ReactNode }) {
  const [hydrated, setHydrated] = useState(loaded);
  useEffect(() => { if (!hydrated) void loadBookmarks().then(() => setHydrated(true)); }, [hydrated]);
  const [revision, setRevision] = useState(0);
  useLayoutEffect(() => {
    if (name !== 'airmail' && !name.startsWith('animal-')) return;
    const key = 'bookmark:' + name;
    refreshers.set(key, () => setRevision(n => n + 1));
    return () => { refreshers.delete(key); };
  }, [name]);
  return hydrated ? <OpenPage key={name + '/' + page + '/' + revision} name={name} page={page}>{children}</OpenPage> : null;
}

function OpenPage({ name, page, children }: { name: string; page: string; children: ReactNode }) {
  const key = 'bookmark:' + name;
  const [store] = useState<Store>(() => {
    let saved = pages.get(key);
    const fields = saved?.page === page && !expiredBookmark(key, saved.ts) ? { ...saved.fields } : {};
    let queued = false, forgotten = false;
    return { fields, save() {
      if (queued || forgotten) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (forgotten || writers.get(key) !== store) return;
        if (key === mailKey) {
          checkFlight();
          if (pages.get(key) !== saved) return;
        }
        const value = { page, fields: { ...fields }, ts: Math.max(Date.now(), (saved?.ts ?? 0) + 1) };
        pages.set(key, value);
        saved = value;
        if (key === mailKey) void writeFlight(value);
        else void writeBookmark(key, value);
      });
    }, forget() {
      forgotten = true;
      pages.delete(key);
      void db.kv.delete(key);
    } };
  });
  useLayoutEffect(() => { writers.set(key, store); }, [key, store]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function useBookmarkState<T>(key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>];
export function useBookmarkState<T>(key: string): [T | undefined, Dispatch<SetStateAction<T | undefined>>];
export function useBookmarkState<T>(key: string, initial?: T | (() => T)) {
  const store = useContext(Context);
  const state = useState<T | undefined>(() => store && Object.hasOwn(store.fields, key)
    ? store.fields[key] as T : typeof initial === 'function' ? (initial as () => T)() : initial);
  const value = state[0];
  useLayoutEffect(() => {
    if (store && (!Object.hasOwn(store.fields, key) || store.fields[key] !== value)) {
      store.fields[key] = value;
      store.save();
    }
  }, [key, value, store]);
  return state;
}

export function useBookmarkRef<T>(key: string, initial: T) {
  const store = useContext(Context);
  const fallback = useRef(initial);
  return store ? {
    get current() { return Object.hasOwn(store.fields, key) ? store.fields[key] as T : initial; },
    set current(value: T) { store.fields[key] = value; store.save(); },
  } : fallback;
}

export function useForgetBookmark() { return useContext(Context)?.forget; }

/** Time spent reading this question on its visits. A detour neither costs reading time nor counts as thinking. */
export function useTimeOnQuestion() {
  const store = useContext(Context);
  const [clock] = useState(() => ({ elapsed: Number(store?.fields.readingMs ?? 0), since: document.hidden ? null : Date.now() as number | null }));
  useLayoutEffect(() => {
    const pause = () => {
      if (clock.since === null) return;
      clock.elapsed += Math.max(0, Date.now() - clock.since);
      clock.since = null;
      if (store) { store.fields.readingMs = clock.elapsed; store.save(); }
    };
    const visible = () => { if (document.hidden) pause(); else clock.since ??= Date.now(); };
    visible();
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('pagehide', pause);
    return () => { document.removeEventListener('visibilitychange', visible); window.removeEventListener('pagehide', pause); pause(); };
  }, [clock, store]);
  return () => clock.elapsed + (clock.since === null ? 0 : Math.max(0, Date.now() - clock.since));
}
