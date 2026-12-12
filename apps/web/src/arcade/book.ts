import { useLiveQuery } from 'dexie-react-hooks';
import { arcadeCheckpoint, db } from '../db';
import { cartridges, harbours, recordMove, validBook, type Game, type GameBook, type Run } from './games';

const empty: GameBook = { games:{}, patches:[], stars:[] };

// Keep the ordinary, portable bookmark shape. A board may be played in two
// windows, so read the latest book inside the same transaction as the move.
async function readBook(key: string): Promise<GameBook> {
  const row = await db.kv.get(key);
  return (row?.value as { fields?: { book?: GameBook } })?.fields?.book ?? empty;
}

export function useArcade(id: string) {
  return useLiveQuery(() => readBook('bookmark:arcade-' + id), [id]);
}

type Pending = { raw: string; book: GameBook };
function readPending(id: string, game: Game): Pending | undefined {
  try {
    const raw = localStorage.getItem(arcadeCheckpoint(id,game));
    if (!raw) return;
    const book: unknown = JSON.parse(raw)?.book;
    if (validBook(id,book) && book.games[game]) return { raw, book };
  } catch { /* Storage is disabled or an interrupted write was unreadable. */ }
}

export function saveArcade(id: string, run: Run) {
  // Keep one small book per game until the landing commits. If a new trail
  // starts while the disk is busy, its predecessor's star travels with it.
  const book = recordMove(readPending(id,run.game)?.book ?? empty,run);
  const raw = JSON.stringify({ move: crypto.randomUUID(), book });
  try { localStorage.setItem(arcadeCheckpoint(id,run.game),raw); } catch { /* IndexedDB can still work */ }
  return commitMove(id,run.game,{ raw, book });
}

async function commitMove(id: string, game: Game, change: Pending, recovering = false) {
  const key = 'bookmark:arcade-' + id;
  const pending = arcadeCheckpoint(id,game);
  await db.transaction('rw',db.kv,async () => {
    const prior = await readBook(key);
    if (recovering && localStorage.getItem(pending) !== change.raw) return;
    const book = recordMove(prior,change.book.games[game]!);
    for (const list of ['patches','stars'] as const) {
      if (change.book[list].includes(game) && !book[list].includes(game)) book[list] = [...book[list],game];
    }
    await db.kv.put({ key, value:{ page:'', fields:{ book }, ts:Date.now() } });
  });
  try {
    if (localStorage.getItem(pending) === change.raw) localStorage.removeItem(pending);
  } catch { /* storage may be disabled */ }
}

export async function recoverArcade() {
  for (const id of harbours) for (const game of cartridges) {
    const change = readPending(id,game);
    if (change) {
      try { await commitMove(id,game,change,true); }
      catch { /* Leave it in place for the next launch. */ }
    }
  }
}
