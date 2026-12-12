import { rippleLetters, shores, type LetterId, type Shore } from './rippleStory';

export const rippleKey = 'bookmark:ripple';
export type SceneId = `${LetterId}-${Shore}`;
export type RippleTrail = {
  letter: LetterId; step: 'read' | 'route' | 'hop' | 'arrive'; pad: number;
  shore?: Shore; pick?: number; hint?: boolean; count?: boolean; missed?: boolean; jumpedFrom?: number;
};
export type RippleBook = { trail: RippleTrail; scenes: SceneId[] };
export type RippleSave = { page: ''; ts: number; fields: { book: RippleBook; move?: string } };
export const start: RippleSave = {
  page: '', ts: 0, fields: { book: { trail: { letter: 'map', step: 'read', pad: rippleLetters.map.from }, scenes: [] } },
};

// A restored file without a move ID is still distinct from an empty preview.
export const moveId = (save: RippleSave) => save.fields.move ?? (save === start ? '' : 'restored');
const validMove = (id: unknown) => typeof id === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id);
export const validPrevious = (id: unknown) => id === '' || id === 'restored' || validMove(id);
const scenes = Object.keys(rippleLetters).flatMap(id => Object.keys(shores).map(shore => id + '-' + shore));
function arrival(t: RippleTrail): SceneId | undefined {
  if (t.step === 'arrive' && t.shore && shores[t.shore]?.pad === t.pad) return `${t.letter}-${t.shore}`;
}

export function validRipple(value: unknown): value is RippleSave {
  const save = value as RippleSave;
  if (save?.page !== '' || !Number.isSafeInteger(save.ts) || save.ts < 0 || !save.fields?.book) return false;
  const move = save.fields.move;
  if (move !== undefined && !validMove(move)) return false;
  const { trail: t, scenes: seen } = save.fields.book;
  if (!t || typeof t.letter !== 'string' || !Object.hasOwn(rippleLetters, t.letter) ||
      !['read', 'route', 'hop', 'arrive'].includes(t.step) || !Number.isInteger(t.pad) || t.pad < 1 || t.pad > 8 ||
      (t.pick !== undefined && ![0, 1, 2].includes(t.pick)) ||
      (t.jumpedFrom !== undefined && (!Number.isInteger(t.jumpedFrom) || t.jumpedFrom < 1 || t.jumpedFrom > 8)) ||
      [t.hint, t.count, t.missed].some(x => x !== undefined && typeof x !== 'boolean')) return false;
  if (t.step === 'hop' || t.step === 'arrive') {
    if (typeof t.shore !== 'string' || !Object.hasOwn(shores, t.shore)) return false;
  } else if (t.shore !== undefined) return false;
  if (!Array.isArray(seen) || !seen.every(id => scenes.includes(id)) || new Set(seen).size !== seen.length) return false;
  const id = arrival(t);
  return t.step !== 'arrive' || (id !== undefined && seen.includes(id));
}

export function rippleMove(current: RippleSave, trail: RippleTrail, move: string, now: number): RippleSave {
  const seen = current.fields.book.scenes;
  const id = arrival(trail);
  const book = { trail, scenes: id && !seen.includes(id) ? [...seen, id] : seen };
  return { page: '', ts: Math.max(current.ts + 1, now), fields: { book, move } };
}

// An intentional turn can go back a step or start another letter. Only the tab
// that saw the current move can change it. Older tabs and files add scenes.
export function mergeRipple(local: RippleSave, next: RippleSave, previous?: string): RippleSave {
  const advance = previous === moveId(local) && next.ts > local.ts;
  const keep = advance ? next : local;
  const { book } = keep.fields;
  const extra = (advance ? local : next).fields.book.scenes.filter(id => !book.scenes.includes(id));
  if (!extra.length) return keep;
  return { ...keep, fields: { ...keep.fields, book: { ...book, scenes: [...book.scenes, ...extra] } } };
}
