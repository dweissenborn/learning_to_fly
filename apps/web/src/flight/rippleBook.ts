import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { db, rippleCheckpoints, ripplePrefix } from '../db';
import { mergeRipple, moveId, rippleKey, rippleMove, start, validPrevious, validRipple, type RippleSave, type RippleTrail } from './rippleSave';

export type { RippleBook, RippleTrail, SceneId } from './rippleSave';

type Change = { previous: string; value: RippleSave };

async function read() {
  const value = (await db.kv.get(rippleKey))?.value;
  return validRipple(value) ? value : start;
}

// Each uncommitted move has its own key. A quick second tap or a different
// tab cannot replace it before the first scene reaches IndexedDB.
async function commit(changes: Change[], recovering = false) {
  const book = await db.transaction('rw', db.kv, async () => {
    const prior = await read();
    let current = prior;
    for (const { previous, value } of changes) {
      if (recovering && !localStorage.getItem(ripplePrefix + value.fields.move)) continue;
      current = mergeRipple(current, value, previous);
    }
    if (current !== prior) await db.kv.put({ key: rippleKey, value: current });
    return current;
  });
  try {
    for (const { value } of changes) localStorage.removeItem(ripplePrefix + value.fields.move);
  } catch { /* Storage may be disabled. The database has the move. */ }
  return book;
}

export async function recoverRipple() {
  const changes: Change[] = [];
  for (const key of rippleCheckpoints()) {
    try {
      const change = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (validPrevious(change?.previous) && validRipple(change.value) &&
          change.value.fields.move && key === ripplePrefix + change.value.fields.move) changes.push(change);
    } catch { /* Ignore an unreadable entry without blocking the other moves. */ }
  }
  if (changes.length) {
    try { await commit(changes.sort((a, b) => a.value.ts - b.value.ts), true); }
    catch { /* Keep the interrupted moves for the next launch. */ }
  }
}

export function useRipple() {
  const stored = useLiveQuery(read, []);
  const pending = useRef<Change[]>([]);
  const [local, setLocal] = useState<RippleSave>();
  const [saveFailed, setSaveFailed] = useState(false);
  const current = local && (!stored || local.ts > stored.ts) ? local : stored;

  function save(next: RippleTrail) {
    if (!current) return;
    // A second input can arrive before React renders or a prior write commits.
    const base = pending.current.at(-1)?.value ?? current;
    const move = crypto.randomUUID();
    const value = rippleMove(base, next, move, Date.now());
    if (!validRipple(value)) { setSaveFailed(true); return; }
    const change = { previous: moveId(base), value };
    try { localStorage.setItem(ripplePrefix + move, JSON.stringify(change)); }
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
