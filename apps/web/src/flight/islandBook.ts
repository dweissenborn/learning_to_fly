import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { db, islandCheckpoints, islandPrefixes } from '../db';
import { validPrevious, type IslandSave } from './islandSave';

type Rules<Book extends { trail: unknown }, Save = IslandSave<Book>> = {
  start: Save;
  valid(value: unknown): value is Save;
  moveId(save: Save): string;
  move(current: Save, trail: Book['trail'], id: string, now: number): Save;
  merge(local: Save, next: Save, previous: string): Save;
};

export function islandBook<Book extends { trail: unknown }>(key: keyof typeof islandPrefixes, rules: Rules<Book>) {
  const { start, valid, moveId, move: makeMove, merge } = rules;
  const prefix = islandPrefixes[key];
  type Save = typeof start;
  type Change = { previous: string; value: Save };

  async function read() {
    const value = (await db.kv.get(key))?.value;
    return valid(value) ? value : start;
  }

  // Each uncommitted move has its own key. A quick second tap or a different
  // tab cannot replace it before the first scene reaches IndexedDB.
  async function commit(changes: Change[], recovering = false) {
    const book = await db.transaction('rw', db.kv, async () => {
      const prior = await read();
      let current = prior;
      for (const { previous, value } of changes) {
        if (recovering && !localStorage.getItem(prefix + value.fields.move)) continue;
        current = merge(current, value, previous);
      }
      if (current !== prior) await db.kv.put({ key, value: current });
      return current;
    });
    try {
      for (const { value } of changes) localStorage.removeItem(prefix + value.fields.move);
    } catch { /* Storage may be disabled. The database has the move. */ }
    return book;
  }

  async function recover() {
    const changes: Change[] = [];
    for (const key of islandCheckpoints(prefix)) {
      try {
        const change = JSON.parse(localStorage.getItem(key) ?? 'null');
        if (validPrevious(change?.previous) && valid(change.value) &&
            change.value.fields.move && key === prefix + change.value.fields.move) changes.push(change);
      } catch { /* Ignore an unreadable entry without blocking the other moves. */ }
    }
    if (changes.length) {
      try { await commit(changes.sort((a, b) => a.value.ts - b.value.ts), true); }
      catch { /* Keep the interrupted moves for the next launch. */ }
    }
  }

  function useBook() {
    const stored = useLiveQuery(read, []);
    const pending = useRef<Change[]>([]);
    const [local, setLocal] = useState<Save>();
    const [saveFailed, setSaveFailed] = useState(false);
    const current = local && (!stored || local.ts > stored.ts) ? local : stored;

    function save(next: Book['trail']) {
      if (!current) return;
      // A second input can arrive before React renders or a prior write commits.
      const base = pending.current.at(-1)?.value ?? current;
      const move = crypto.randomUUID();
      const value = makeMove(base, next, move, Date.now());
      if (!valid(value)) { setSaveFailed(true); return; }
      const change = { previous: moveId(base), value };
      try { localStorage.setItem(prefix + move, JSON.stringify(change)); }
      catch { /* IndexedDB can still save the move. */ }
      setLocal(value);
      const changes = [...pending.current, change];
      pending.current = changes;
      void commit(changes).then(saved => {
        if (pending.current === changes) pending.current = [];
        setLocal(last => last === value ? saved : last);
        setSaveFailed(false);
      }, () => setSaveFailed(true));
    }
    return { book: current?.fields.book, save, saveFailed };
  }

  return { useBook, recover };
}
