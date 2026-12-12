import { islandBook } from './islandBook';
import { rippleAlbum, rippleKey } from './rippleSave';

export type { RippleBook, RippleTrail, SceneId } from './rippleSave';
export const { useBook: useRipple, recover: recoverRipple } = islandBook(rippleKey, rippleAlbum);
