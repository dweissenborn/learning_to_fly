import { describe, expect, it } from 'vitest';
import { ADVENTURES, portName } from './adventures';
import { cargo, INVITATIONS, islandPlan, keepPage, openVoyage, voyageKey } from './encores';

describe('where the harbour audience takes the show', () => {
  for (const book of ADVENTURES) it(book.title + ' carries each edition to two different ports with its actual cargo', () => {
    const invites = INVITATIONS.filter(v => v.act === book.id);
    expect(new Set(invites.map(v => portName(v.port))).size).toBe(2);
    const keys = new Set<string>();
    for (const v of invites) for (const find of [0, 1] as const) for (const plan of [0, 1] as const) for (const ending of [0, 1] as const) {
      const museum = book.id === 'museum', size = book.make.plans[plan].size;
      for (let amount = museum ? 0 : 1; amount <= (museum ? size : 4); amount++) {
        const e = { find, plan, ending, amount }, key = voyageKey(v.id, e);
        expect(keys.has(key)).toBe(false);
        keys.add(key);
        const source = cargo(book.id, e), expected = museum ? size - amount : size * amount / (book.id === 'lantern' ? 2 : 1);
        expect(source.n).toBe(expected);
        expect(source.line).toContain(book.find.choices[find].item);
        const start = openVoyage(v, e), limits = islandPlan(v, expected, start.amount);
        expect(start.amount).toBeGreaterThanOrEqual(limits.min);
        expect(start.amount).toBeLessThanOrEqual(limits.max);
        for (let move = limits.min; move <= limits.max; move++) {
          const result = islandPlan(v, expected, move);
          const shown = result.rows.reduce((n, r) => n + r.filled, 0);
          if (v.id === 'drawer') {
            expect(shown).toBe(expected + 1);
            expect(result.rows).toHaveLength(Math.ceil((expected + 1) / move));
            expect(result.result).toBe(v.endings[result.rows.length * move - shown]);
          } else if (v.id === 'seedpress') expect(shown).toBe(expected + 2 * move);
          else if (v.id === 'echo' || v.id === 'starmap') {
            expect(result.rows.map(r => r.filled)).toEqual([move, expected - move]);
          } else expect(shown).toBe(move * expected);
          expect(result.rows.every(r => r.filled >= 0 && r.filled <= r.spaces)).toBe(true);
          expect(v.endings).toContain(result.result);
        }
      }
    }
  });

  it('distinguishes editions that carry the same total in a different rhythm', () => {
    const twoPerTicket = cargo('tune', { find: 0, ending: 1, plan: 0, amount: 3 });
    const threePerTicket = cargo('tune', { find: 0, ending: 1, plan: 1, amount: 2 });
    expect(twoPerTicket.n).toBe(threePerTicket.n);
    expect(twoPerTicket.line).toContain('3 tickets with 2 taps');
    expect(threePerTicket.line).toContain('2 tickets with 3 taps');
  });

  it('keeps both trails and old numbers without making a duplicate page on a second visit', () => {
    const v = openVoyage(INVITATIONS[0], { find: 0, plan: 0, amount: 2, ending: 1 });
    expect(keepPage(v)).toBe(v);
    const first = keepPage({ ...v, trail: 1, amount: 0 });
    const second = keepPage({ ...first, trail: 0, amount: 3 });
    const again = keepPage({ ...second, trail: 1, amount: 0 });
    expect(again.pages).toEqual([{ trail: 1, amount: 0 }, { trail: 0, amount: 3 }]);
    expect(again.step).toBe('kept');
    expect(first.pages).toHaveLength(1);
  });
});
