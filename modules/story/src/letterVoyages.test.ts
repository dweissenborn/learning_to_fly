import { describe, expect, it } from 'vitest';
import { ADVENTURES, portName, type Edition } from './adventures';
import { cargo, INVITATIONS, islandPlan } from './encores';
import { atPort, DOCKS, emptyPostbook, land, letterKey, memoryLine, nextLetter, openLetter, parcel, planDelivery } from './letterVoyages';

describe('the letters that come back from the harbour show', () => {
  for (const v of INVITATIONS) it(v.title + ' packs the exact edition, trail and kept count', () => {
    const a = ADVENTURES.find(a => a.id === v.act)!;
    const keys = new Set<string>();
    for (const find of [0, 1] as const) for (const plan of [0, 1] as const) for (const ending of [0, 1] as const) {
      const size = a.make.plans[plan].size, museum = a.id === 'museum';
      for (let amount = museum ? 0 : 1; amount <= (museum ? size : 4); amount++) {
        const edition = { find, ending, plan, amount }, n = cargo(a.id, edition).n;
        const { min, max } = islandPlan(v, n, v.id === 'drawer' ? 2 : 0);
        for (let move = min; move <= max; move++) for (const trail of [0, 1] as const) {
          const page = { trail, amount: move }, key = letterKey(v.id, edition, page);
          expect(keys.has(key)).toBe(false); keys.add(key);
          const box = parcel({ id: v.id, edition, page });
          const marks = { echo: move, railband: n * move, starmap: move, sailplay: n * move, seedpress: n + 2 * move, drawer: n + 1 }[v.id];
          expect([box.total, box.marks, box.find]).toEqual([marks + 1, marks, a.find.choices[find].item]);
          expect(box.record).toBe(islandPlan(v, n, move).line);
        }
      }
    }
  });

  it('each pair of requests leads to different islands and every dock can reach every other', () => {
    const ports = INVITATIONS.map(v => v.port).sort();
    expect(Object.keys(DOCKS).sort()).toEqual(ports);
    for (const from of ports) {
      const dock = DOCKS[from], routes = dock.routes.map(r => r.to);
      expect(routes).toHaveLength(2); expect(new Set([from, ...routes]).size).toBe(3);
      expect(dock.atLanding).toHaveLength(3);
      const reachable = new Set([from]);
      for (const port of reachable) for (const r of DOCKS[port].routes) reachable.add(r.to);
      expect([...reachable].sort()).toEqual(ports);
    }
  });

  it('remembers hand and post separately across return visits, fresh sheets and different originals', () => {
    const e: Edition = { find: 1, plan: 0, amount: 6, ending: 0 }, p = { trail: 1, amount: 0 } as const;
    const key = letterKey('seedpress', e, p);
    let book = openLetter(emptyPostbook, 'seedpress', e, p);
    expect(parcel(book.trips[key]).total).toBe(1);
    expect(openLetter(book, 'seedpress', e, p)).toBe(book);
    expect(planDelivery(key, book.trips[key])).toBeUndefined();
    expect(land(book, key)).toBe(book);
    const sail = (slot: string, route: 0 | 1, hand: number) => {
      book = land({ ...book, trips: { ...book.trips, [slot]: { ...book.trips[slot], step: 'pack', route, hand } } }, slot);
      expect(land(book, slot)).toBe(book);
      return book.landings[book.landings.length - 1];
    };
    const first = sail(key, 0, 0);
    expect(first).toMatchObject({ from: 'nursery', to: 'fossil', other: 'reef', hand: 0, post: 1 });
    expect(memoryLine(book, first, 'fossil')).toContain('the pocket museum with the shell print');
    expect(memoryLine(book, first, 'reef')).toContain('1 picture stamp');
    book = nextLetter(book, key); expect(nextLetter(book, key)).toBe(book);
    expect(book.trips[key]).toMatchObject({ from: 'fossil', step: 'read', route: null, hand: 1 });
    const second = sail(key, 1, 1);
    expect(second).toMatchObject({ to: 'nursery', other: 'star', hand: 1, post: 0 });
    expect(atPort(second, 'star')).toBe(false);
    const other = { ...e, find: 0 as const, amount: 5 }, key2 = letterKey('seedpress', other, p);
    book = openLetter(book, 'seedpress', other, p);
    const third = sail(key2, 0, 1);
    const kept = book.landings.filter(d => atPort(d, 'fossil'));
    expect(kept).toEqual([first, third]);
    expect(kept.map(d => memoryLine(book, d, 'fossil'))).toEqual([
      expect.stringContaining('the shell print'), expect.stringContaining('the fern print')]);
    expect(book.trips[key].from).toBe('fossil');
    expect(portName(third.to)).toBe('Fossil Bay');
  });
});
