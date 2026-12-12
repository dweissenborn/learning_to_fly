import { album, validPage, type IslandSave } from './islandSave';
import { moonBridges, type ArchId, type BridgeId } from './moonStory';

export const moonKey = 'bookmark:moon';
export type ShowId = `${BridgeId}-${ArchId}`;
export type MoonTrail = {
  bridge: BridgeId; step: 'arch' | 'fill' | 'show'; arch?: ArchId; wet?: ArchId;
  group?: number; count?: boolean; wave?: number;
};
export type MoonBook = { trail: MoonTrail; shows: ShowId[] };
export type MoonSave = IslandSave<MoonBook>;
export const start: MoonSave = {
  page: '', ts: 0, fields: { book: { trail: { bridge: 'pond', step: 'arch' }, shows: [] } },
};

const shows = Object.entries(moonBridges).flatMap(([id, bridge]) =>
  Object.entries(bridge.arches).filter(([, show]) => show).map(([arch]) => id + '-' + arch));
const inRange = (n: number, max: number) => Number.isInteger(n) && n >= 1 && n <= max;

function ending(t: MoonTrail): ShowId | undefined {
  if (t.step !== 'show' || !t.arch) return;
  const show = moonBridges[t.bridge]?.arches?.[t.arch];
  if (show && t.group === show.hooks - show.filled) return `${t.bridge}-${t.arch}`;
}

export function validMoon(value: unknown): value is MoonSave {
  const save = value as MoonSave;
  if (!validPage(save)) return false;
  const { trail: t, shows: seen } = save.fields.book;
  if (!Array.isArray(seen) || !seen.every(id => shows.includes(id)) || new Set(seen).size !== seen.length) return false;
  if (!t || typeof t.bridge !== 'string' || !Object.hasOwn(moonBridges, t.bridge)) return false;
  const arches = moonBridges[t.bridge].arches;
  if (t.step === 'arch') {
    return t.arch === undefined && t.group === undefined && t.count === undefined && t.wave === undefined &&
      (t.wet === undefined || (typeof t.wet === 'string' && arches[t.wet] === null));
  }
  if (t.wet !== undefined || typeof t.arch !== 'string' || !Object.hasOwn(arches, t.arch) || !arches[t.arch] ||
      (t.count !== undefined && typeof t.count !== 'boolean')) return false;
  if (t.step === 'fill') return t.wave === undefined && (t.group === undefined || inRange(t.group, 8));
  const id = ending(t);
  return id !== undefined && seen.includes(id) && (t.wave === undefined || inRange(t.wave, t.group ?? 0));
}

export const moonAlbum = album<MoonTrail, ShowId, 'shows'>(start, 'shows', ending, validMoon);
export const { moveId, move: moonMove, merge: mergeMoon } = moonAlbum;
