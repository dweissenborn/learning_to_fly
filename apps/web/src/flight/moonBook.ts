import { islandBook } from './islandBook';
import { moonAlbum, moonKey } from './moonSave';

export type { MoonBook, MoonTrail, ShowId } from './moonSave';
export const { useBook: useMoon, recover: recoverMoon } = islandBook(moonKey, moonAlbum);
