import { album, validPage, type IslandSave } from './islandSave';
import { rippleLetters, shores, type LetterId, type Shore } from './rippleStory';
export { validPrevious } from './islandSave';

export const rippleKey = 'bookmark:ripple';
export type SceneId = `${LetterId}-${Shore}`;
export type RippleTrail = {
  letter: LetterId; step: 'read' | 'route' | 'hop' | 'arrive'; pad: number;
  shore?: Shore; pick?: number; hint?: boolean; count?: boolean; missed?: boolean; jumpedFrom?: number;
};
export type RippleBook = { trail: RippleTrail; scenes: SceneId[] };
export type RippleSave = IslandSave<RippleBook>;
export const start: RippleSave = {
  page: '', ts: 0, fields: { book: { trail: { letter: 'map', step: 'read', pad: rippleLetters.map.from }, scenes: [] } },
};

const scenes = Object.keys(rippleLetters).flatMap(id => Object.keys(shores).map(shore => id + '-' + shore));
function arrival(t: RippleTrail): SceneId | undefined {
  if (t.step === 'arrive' && t.shore && shores[t.shore]?.pad === t.pad) return `${t.letter}-${t.shore}`;
}

export function validRipple(value: unknown): value is RippleSave {
  const save = value as RippleSave;
  if (!validPage(save)) return false;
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

export const rippleAlbum = album<RippleTrail, SceneId, 'scenes'>(start, 'scenes', arrival, validRipple);
export const { moveId, move: rippleMove, merge: mergeRipple } = rippleAlbum;
