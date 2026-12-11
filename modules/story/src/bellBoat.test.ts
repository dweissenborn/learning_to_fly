import { describe, expect, it } from 'vitest';
import { BELL_PORTS, bellTrail, moveSearch, stampFinds, stampStock } from './bellBoat';
import { DOCKS, emptyPostbook, land, openLetter, type Landing, type Postbook } from './letterVoyages';

const first: Landing = { letter: 'echo/0-0-2-0/0-2', from: 'reef', to: 'rail', other: 'nursery', hand: 1, post: 2 };

describe('what the stamps build', () => {
  it('counts only delivered stamps and preserves both kinds across unrelated voyages', () => {
    const later = { ...first, letter: 'another parcel', from: 'cape', to: 'reef', other: 'rail', hand: 0, post: 3 };
    expect(stampStock([first, later], 'reef')).toEqual({ hand: 0, post: 0 });
    for (const port of Object.keys(DOCKS)) {
      const p = BELL_PORTS[port];
      expect(stampFinds(port, { hand: 0, post: 0 })).toEqual([]);
      expect(stampFinds(port, { hand: 1, post: 0 })).toEqual([{ open: p.hand.open, lines: [p.hand.one] }]);
      expect(stampFinds(port, { hand: 0, post: 2 })).toEqual([{ open: p.post.open, lines: [p.post.one, p.post.more] }]);
      expect(stampFinds(port, { hand: 2, post: 1 }).map(f => f.open)).toEqual([p.hand.open, p.post.open, p.both.open]);
    }
    expect(stampStock([first, later], 'rail')).toEqual({ hand: 1, post: 3 });
    expect(stampStock([first, later], 'nursery')).toEqual({ hand: 0, post: 2 });
  });
});

describe('two witnesses to the same bell boat', () => {
  for (const [from, dock] of Object.entries(DOCKS)) it(from + ' has one and only one dock that fits both clues on each sailing', () => {
    for (const route of [0, 1]) for (let total = 1; total <= 37; total++) for (let hand = 0; hand <= total; hand++) {
      const d = { letter: first.letter, from, to: dock.routes[route].to, other: dock.routes[1 - route].to, hand, post: total - hand };
      const t = bellTrail(d);
      const ports = new Set(t.cards.map(c => c.port));
      expect(ports.size).toBe(4); expect(ports.has(d.to) || ports.has(d.other)).toBe(false);
      expect(t.cards.filter(c => c.sign === t.sign)).toHaveLength(2);
      expect(t.number).toBe(t.rub ? d.post - 2 : d.post + 2);
      expect(t.cards.filter(c => c.number === t.number)).toHaveLength(2);
      expect(t.cards.filter(c => c.sign === t.sign && c.number === t.number).map(c => c.port)).toEqual([t.mooring]);
    }
  });

  it('honours an old landing, wrong turns, repeat visits and a later tide', () => {
    const opened = openLetter(emptyPostbook, 'echo', { find: 0, plan: 0, amount: 2, ending: 0 }, { trail: 0, amount: 2 });
    const key = Object.keys(opened.trips)[0];
    let book: Postbook = { ...opened, landings: [{ ...first, letter: key }] };
    expect(moveSearch(book, 4, 'open')).toBe(book);
    book = moveSearch(book, 0, 'open');
    expect(moveSearch(book, 0, 'ring')).toBe(book);
    book = moveSearch(book, 0, 'chart');
    expect(moveSearch(book, 0, { sail: 'rail' })).toBe(book);
    for (const port of ['reef', 'reef', 'star']) {
      book = moveSearch(book, 0, { sail: port });
      if (port !== 'star') {
        expect(moveSearch(book, 0, 'ring')).toBe(book);
        book = moveSearch(book, 0, 'chart');
      }
    }
    book = moveSearch(book, 0, 'ring');
    expect(book.bellSearches?.[0]).toMatchObject({ rang: true, visits: ['reef', 'star'] });
    expect(moveSearch(book, 0, 'ring')).toBe(book);
    const next = land({ ...book, trips: { [key]: { ...book.trips[key], step: 'pack', route: 0, hand: 3 } } }, key);
    expect(next.bellSearches).toEqual(book.bellSearches);
    expect(bellTrail(next.landings[0]).mooring).toBe('star');
    expect(bellTrail(next.landings[1]).mooring).toBe('reef');
    expect(moveSearch(next, 1, 'open').bellSearches?.[1].visits).toEqual([]);
  });
});
