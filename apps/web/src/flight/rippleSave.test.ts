import { expect, it } from 'vitest';
import { mergeRipple, moveId, rippleMove, start, validPrevious, validRipple, type RippleTrail } from './rippleSave';

const hop: RippleTrail = { letter: 'map', step: 'hop', pad: 5, shore: 'reeds', count: true };
const landed = rippleMove(start, { ...hop, step: 'arrive' }, crypto.randomUUID(), 10);
const other = rippleMove(start, { letter: 'echo', step: 'arrive', shore: 'cave', pad: 7 }, crypto.randomUUID(), 20);

it('awards a scene once on arrival, never for merely standing on the right pad', () => {
  expect(start.fields.book).toEqual({ trail: { letter: 'map', step: 'read', pad: 3 }, scenes: [] });
  expect(rippleMove(start, hop, crypto.randomUUID(), 9).fields.book.scenes).toEqual([]);
  expect(landed.fields.book.scenes).toEqual(['map-reeds']);
  expect(rippleMove(landed, landed.fields.book.trail, crypto.randomUUID(), 11).fields.book.scenes).toEqual(['map-reeds']);
});

it('keeps a live trail on reimport and merges a stale tab’s discoveries exactly once', () => {
  const active = rippleMove(landed, { ...hop, pad: 4, missed: true }, crypto.randomUUID(), 11);
  const imported = mergeRipple(active, other);
  expect(imported.fields.book).toEqual({ trail: active.fields.book.trail, scenes: ['map-reeds', 'echo-cave'] });
  expect(mergeRipple(imported, other)).toBe(imported);
  expect(mergeRipple(active, other, '')).toEqual(imported);
  expect(mergeRipple(imported, landed, '')).toBe(imported);
});

it('recovers rapid moves in order, including a change of letter immediately after landing', () => {
  const next = rippleMove(landed, { letter: 'reed', step: 'read', pad: 8, pick: 0 }, crypto.randomUUID(), 10);
  expect(next.ts).toBeGreaterThan(landed.ts);
  const first = mergeRipple(start, landed, '');
  const restored = mergeRipple(first, next, moveId(first));
  expect(restored.fields.book).toEqual({ trail: next.fields.book.trail, scenes: ['map-reeds'] });
  expect(mergeRipple(restored, landed, '')).toBe(restored);
});

it('an interrupted stale queue contributes scenes without replacing the current route', () => {
  const next = rippleMove(landed, { ...hop, pad: 2 }, crypto.randomUUID(), 30);
  const concurrent = mergeRipple(start, other, moveId(start));
  const merged = mergeRipple(concurrent, landed, moveId(start));
  expect(merged.fields.book.scenes).toEqual(['echo-cave', 'map-reeds']);
  expect(merged.fields.book.trail).toEqual(other.fields.book.trail);
  expect(mergeRipple(merged, next, moveId(landed))).toBe(merged);
});

it('an empty preview cannot replace a restored trail without a move ID', () => {
  const restored = { ...landed, fields: { book: landed.fields.book } };
  const next = rippleMove(restored, hop, crypto.randomUUID(), 12);
  expect(validRipple(restored)).toBe(true);
  expect(mergeRipple(restored, next, moveId(start))).toBe(restored);
  expect(mergeRipple(restored, next, moveId(restored))).toBe(next);
});

it('rejects malformed boards, forged move keys and impossible arrivals', () => {
  expect(validRipple(landed)).toBe(true);
  expect(validRipple(other)).toBe(true);
  for (const patch of [{ pad: 0 }, { pad: 9 }, { pad: 5.5 }, { step: 'arrive', pad: 7 },
    { shore: undefined }, { shore: 'constructor' }, { letter: '__proto__' }, { step: 'unknown' }, { hint: 1 }, { pick: 3 }]) {
    expect(validRipple(rippleMove(start, { ...hop, ...patch } as RippleTrail, crypto.randomUUID(), 10))).toBe(false);
  }
  for (const move of ['', '__proto__', 'ltf.ripple.other.123', 5, null]) {
    expect(validRipple({ ...landed, fields: { ...landed.fields, move } })).toBe(false);
    expect(validPrevious(move)).toBe(move === '');
  }
  expect(validRipple({ ...landed, ts: 1e100 })).toBe(false);
  for (const scenes of [[], ['map-cave'], ['map-reeds', 'map-reeds'], ['map-reeds', 'bad']]) {
    expect(validRipple({ ...landed, fields: { book: { ...landed.fields.book, scenes } } })).toBe(false);
  }
});
