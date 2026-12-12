import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { recordMove, type GameBook, type Run } from './games';

// Keep the ordinary, portable bookmark shape. A board may be played in two
// windows, so read the latest book inside the same transaction as the move.
async function readBook(key: string): Promise<GameBook> {
  const row = await db.kv.get(key);
  return (row?.value as { fields?: { book?: GameBook } })?.fields?.book ?? { games:{}, patches:[], stars:[] };
}

export function useArcade(id: string) {
  return useLiveQuery(() => readBook('bookmark:arcade-' + id), [id]);
}

export function saveArcade(id: string, run: Run) {
  const key = 'bookmark:arcade-' + id;
  return db.transaction('rw',db.kv,async () => {
    const book = recordMove(await readBook(key),run);
    await db.kv.put({ key, value:{ page:'', fields:{ book }, ts:Date.now() } });
  });
}
