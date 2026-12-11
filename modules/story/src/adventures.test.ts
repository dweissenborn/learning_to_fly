import { describe, expect, it } from 'vitest';
import { ADVENTURES, bookLabel, buildModel, editionKey, portName, withItem, type Pick } from './adventures';

describe('island adventures', () => {
  for (const a of ADVENTURES) it(a.title + ' keeps the story, the count and its picture together on every route', () => {
    const keys = new Set<string>(), labels = new Set<string>();
    expect([a.find, a.make, a.share].map(s => portName(s.port)).filter(Boolean)).toHaveLength(3);
    for (const find of [0, 1] as const) {
      const item = a.find.choices[find].item;
      for (const page of [a.make, a.share]) expect(withItem(page.opening, item)).toContain(item);
      expect(a.share.visitors[find].length).toBeGreaterThan(0);
      for (const plan of [0, 1] as const) {
        const size = a.make.plans[plan].size, { min, max } = buildModel(a.id, size, 2);
        for (let n = min; n <= max; n++) {
          const model = buildModel(a.id, size, n), cells = model.groups.flat();
          const marks = cells.filter(Boolean).length;
          if (a.id === 'museum') { expect(cells.length).toBe(size); expect(marks).toBe(size - n); }
          else { expect(model.groups).toHaveLength(n); expect(cells.length).toBe(n * size); expect(marks).toBe(a.id === 'lantern' ? n * size / 2 : n * size); }
          expect(model.line).toContain(String(marks));
          for (const ending of [0, 1] as Pick[]) {
            const edition = { find, plan, amount: n, ending };
            keys.add(editionKey(edition)); labels.add(bookLabel(a, edition));
          }
        }
      }
    }
    expect(keys.size).toBe(a.id === 'museum' ? 64 : 32);
    expect(labels.size).toBe(keys.size);
  });
});
