import { album, validPage, type IslandSave } from './islandSave';
import { parade, parades, places, type FlagTrail, type Parade } from './flagPlay';

export const flagKey = 'bookmark:flag';
export type FlagBook = { trail: FlagTrail; parades: Parade[] };
export type FlagSave = IslandSave<FlagBook>;
const start: FlagSave = {
  page:'', ts:0, fields:{ book:{ trail:{ step:'letter',flags:[] }, parades:[] } },
};
const ending = (t: FlagTrail) => t.step === 'parade' ? parade(t.flags) : undefined;
function valid(value: unknown): value is FlagSave {
  const save = value as FlagSave;
  if (!validPage(save)) return false;
  const { trail:t, parades:seen } = save.fields.book;
  if (!Array.isArray(seen) || seen.length > 5 || new Set(seen).size !== seen.length ||
      !seen.every(id => typeof id === 'string' && Object.hasOwn(parades,id))) return false;
  if (!Array.isArray(t?.flags) || t.flags.length > 5 || new Set(t.flags).size !== t.flags.length ||
      !t.flags.every(f => places.includes(f))) return false;
  if (t.step === 'letter') return !t.flags.length && t.count === undefined &&
    (t.train === undefined || typeof t.train === 'boolean');
  if (t.train !== undefined) return false;
  if (t.step === 'flags') return t.count === undefined || typeof t.count === 'boolean';
  const id = ending(t);
  return !!id && seen.includes(id) && t.count === undefined;
}
export const flagAlbum = album<FlagTrail, Parade, 'parades'>(start,'parades',ending,valid);
