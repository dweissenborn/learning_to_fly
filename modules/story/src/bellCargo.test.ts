import { describe, expect, it } from 'vitest';
import { cargoPlan, islandStock, moveCargo, openCargo, PROJECTS } from './bellCargo';
import { bellTrail, moveSearch, newSearch } from './bellBoat';
import { DOCKS, emptyPostbook, type Landing, type Postbook } from './letterVoyages';

const tide: Landing = { letter: 'a', from: 'reef', to: 'rail', other: 'nursery', hand: 1, post: 2 };

describe('the cargo brought by the bell', () => {
  it('conserves the load for every pair of islands and every split, including empty boats', () => {
    expect(Object.keys(PROJECTS).sort()).toEqual(Object.keys(DOCKS).sort());
    for (const [from, dock] of Object.entries(DOCKS)) {
      const d = { ...tide, from, to: dock.routes[0].to, other: dock.routes[1].to };
      const c = openCargo(emptyPostbook, d), { needs, total } = cargoPlan(d, c);
      expect(needs).toEqual([PROJECTS[d.to].size, PROJECTS[d.other].size]);
      for (let first = 0; first <= total; first++) {
        let pack = moveCargo(c, d, 'pack');
        expect(moveCargo(pack, d, 'send')).toBe(pack);
        expect(moveCargo(pack, d, { bin: 0, change: -1 })).toBe(pack);
        for (let i = 0; i < first; i++) pack = moveCargo(pack, d, { bin: 0, change: 1 });
        pack = moveCargo(pack, d, { bin: 1, change: 'rest' });
        expect(cargoPlan(d, pack).aboard).toBe(0);
        expect(moveCargo(pack, d, { bin: 0, change: 1 })).toBe(pack);
        if (first) {
          pack = moveCargo(pack, d, { bin: 0, change: -1 }); expect(cargoPlan(d, pack).aboard).toBe(1);
          pack = moveCargo(pack, d, { bin: 0, change: 1 });
        }
        const sent = moveCargo(pack, d, 'send');
        expect(sent).toMatchObject({ loads: [first, total - first], sent: true, page: 'map' });
        expect(moveCargo(sent, d, 'send')).toBe(sent);
        expect(moveCargo(sent, d, { bin: 1, change: -1 })).toBe(sent);
        expect(moveCargo(sent, d, { visit: d.from })).toBe(sent);
      }
    }
  });

  it('keeps old bells, fixed letters, unfinished workshops and new tides independent', () => {
    const old = { ...newSearch, step: 'shore' as const, port: bellTrail(tide).mooring, rang: true };
    let book: Postbook = { ...emptyPostbook, landings: [tide, tide, tide], bellSearches: { 0: old, 1: old } };
    expect(moveSearch(book, 2, { cargo: 'open' })).toBe(book);
    expect(moveSearch(book, 0, { cargo: 'send' })).toBe(book);
    book = moveSearch(book, 1, { cargo: 'open' }); // Its letters were written before tide 0's cargo came.
    book = moveSearch(book, 0, { cargo: 'open' });
    book = moveSearch(book, 0, { cargo: 'pack' });
    book = moveSearch(book, 0, { cargo: { bin: 0, change: 1 } });
    book = moveSearch(book, 0, { cargo: { bin: 1, change: 'rest' } });
    expect(islandStock(book, 'rail')).toEqual({ boards: 0, boats: 0 });
    book = moveSearch(book, 0, { cargo: 'send' });
    for (const port of ['nursery', 'rail', 'nursery']) book = moveSearch(book, 0, { cargo: { visit: port } });
    expect(book.bellSearches![0].cargo?.visits).toEqual(['nursery', 'rail']);
    expect(islandStock(book, 'nursery')).toEqual({ boards: 6, boats: 1 });
    expect(islandStock(book, 'rail')).toEqual({ boards: 1, boats: 1 });
    book = moveSearch(book, 0, 'boat');
    expect(moveSearch(book, 0, 'ring')).toBe(book);
    expect(moveSearch(book, 0, { cargo: 'open' }).bellSearches![0].cargo).toMatchObject({ page: 'visit', port: 'nursery' });
    expect(cargoPlan(tide, book.bellSearches![1].cargo!).needs).toEqual([4, 3]);
    book = moveSearch(book, 2, 'chart');
    book = moveSearch(book, 2, { sail: bellTrail(tide).mooring });
    book = moveSearch(book, 2, 'ring');
    const next = book.bellSearches![2].cargo!;
    expect(next.held).toEqual([1, 0]);
    expect(cargoPlan(tide, next)).toEqual({ needs: [3, 3], total: 6, aboard: 6 });
  });
});
