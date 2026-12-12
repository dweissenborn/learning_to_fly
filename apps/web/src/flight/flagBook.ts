import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { ModuleManifest, ReefMail } from '../host';
import { flagAlbum, flagKey } from './flagSave';
import { islandBook } from './islandBook';

export type { FlagBook } from './flagSave';
export const { useBook: useFlags, recover: recoverFlags } = islandBook(flagKey,flagAlbum);

// Only completed Leaf parades change Speck’s sketch. The parade order
// can differ between two imports, so this is a membership check.
export function useLeafParade(reef: boolean) {
  return useLiveQuery(async () => {
    if (!reef) return false;
    const save = (await db.kv.get(flagKey))?.value;
    return flagAlbum.valid(save) && save.fields.book.parades.includes('leaf');
  }, [reef], false);
}

export type Memories = ReefMail & { sketch?: 0 | 1; wave?: boolean };
// Opening a note must not create a blank visit, change a story or save a
// copy of a previous activity. Re-read only these two boards on each visit.
export function useReefMail(source?: ModuleManifest['reefMail']) {
  return useLiveQuery(async (): Promise<Memories> => {
    const row = await db.kv.get('bookmark:animal-reef');
    const sketches = (row?.value as { fields?:{ book?:{ sketches?: unknown } } })?.fields?.book?.sketches;
    const sketch = Array.isArray(sketches) ? sketches.findLast(id => id === 0 || id === 1) : undefined;
    const wave = Array.isArray(sketches) && sketches.includes(0);
    if (!source) return { sketch,wave };
    const mail = await db.kv.get('bookmark:' + source.bookmark);
    const fields = (mail?.value as { fields?:Record<string,unknown> })?.fields;
    return { sketch,wave, ...source.read(fields ?? {}) };
  }, [source]);
}
