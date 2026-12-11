import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { db, expiredBookmark } from './db';

interface Page { page: string; fields: Record<string, unknown>; ts: number }
interface Store { fields: Page['fields']; save: () => void; forget: () => void }
const Context = createContext<Store | null>(null);

// Read once per learner (changing learners reloads the app). Later question changes can draw their controls
// in the same render as the question, including a return to partially filled answer boxes.
const pages = new Map<string, Page>();
const writers = new Map<string, Store>();
let ready: Promise<void> | undefined;
let loaded = false;
export function loadBookmarks() {
  return ready ??= db.kv.where('key').startsWith('bookmark:').toArray().then(rows => {
    for (const row of rows) pages.set(row.key, row.value as Page);
    loaded = true;
  });
}

/** One current page per activity or question. These rows never enter the family outbox. */
export function Bookmark({ name, page = '', children }: { name: string; page?: string; children: ReactNode }) {
  const [hydrated, setHydrated] = useState(loaded);
  useEffect(() => { if (!hydrated) void loadBookmarks().then(() => setHydrated(true)); }, [hydrated]);
  return hydrated ? <OpenPage key={name + '/' + page} name={name} page={page}>{children}</OpenPage> : null;
}

function OpenPage({ name, page, children }: { name: string; page: string; children: ReactNode }) {
  const key = 'bookmark:' + name;
  const [store] = useState<Store>(() => {
    const saved = pages.get(key);
    const fields = saved?.page === page && !expiredBookmark(key, saved.ts) ? { ...saved.fields } : {};
    let queued = false, forgotten = false;
    return { fields, save() {
      if (queued || forgotten) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (forgotten || writers.get(key) !== store) return;
        const value = { page, fields: { ...fields }, ts: Date.now() };
        pages.set(key, value);
        void db.kv.put({ key, value });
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
