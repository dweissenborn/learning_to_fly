export type IslandSave<Book> = { page: ''; ts: number; fields: { book: Book; move?: string } };

const validMove = (id: unknown) => typeof id === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id);
export const validPrevious = (id: unknown) => id === '' || id === 'restored' || validMove(id);
export function validPage(save: IslandSave<unknown>) {
  if (save?.page !== '' || !Number.isSafeInteger(save.ts) || save.ts < 0 || !save.fields?.book) return false;
  return save.fields.move === undefined || validMove(save.fields.move);
}

// Each island has a freely changeable trail and a collection that only grows.
export function album<Trail, Id extends string, Field extends string>(
  start: IslandSave<{ trail: Trail } & Record<Field, Id[]>>,
  field: Field, ending: (trail: Trail) => Id | undefined, valid: (value: unknown) => value is typeof start,
) {
  type Save = typeof start;
  // A restored file without a move ID is still distinct from an empty preview.
  const moveId = (save: Save) => save.fields.move ?? (save === start ? '' : 'restored');
  function move(current: Save, trail: Trail, move: string, now: number): Save {
    const seen = current.fields.book[field];
    const id = ending(trail);
    const book = { ...start.fields.book, trail, [field]: id && !seen.includes(id) ? [...seen, id] : seen };
    return { page: '', ts: Math.max(current.ts + 1, now), fields: { book, move } };
  }
  // Only a turn that follows the current move can change the trail.
  // Older tabs and files still contribute any missing discoveries.
  function merge(local: Save, next: Save, previous?: string): Save {
    const advance = previous === moveId(local) && next.ts > local.ts;
    const keep = advance ? next : local;
    const { book } = keep.fields;
    const extra = (advance ? local : next).fields.book[field].filter(id => !book[field].includes(id));
    if (!extra.length) return keep;
    return { ...keep, fields: { ...keep.fields, book: { ...book, [field]: [...book[field], ...extra] } } };
  }
  function restore(local: unknown, incoming: unknown) {
    if (!valid(incoming)) return local;
    return valid(local) ? merge(local, incoming) : incoming;
  }
  return { start, valid, moveId, move, merge, restore };
}
