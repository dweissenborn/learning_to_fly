import { expect, it } from 'vitest';
import { changeFlag, flagHint, parade, parades, places, type FlagTrail, type Place } from './flagPlay';
import { flagAlbum, type FlagSave } from './flagSave';

const move = (trail: FlagTrail, from: FlagSave = flagAlbum.start) => flagAlbum.move(from, trail, crypto.randomUUID(), 10);
const board = (...flags: Place[]): FlagTrail => ({ step: 'flags', flags });

it('lets every five-flag plan work or be fixed by moving just one flag', () => {
  const found = new Set<string>();
  let checked = 0, swaps = 0;
  for (let mask = 0; mask < 128; mask++) {
    const flags = places.filter((_,i) => mask & (1 << i));
    if (flags.length > 5) continue;
    const at = board(...flags);
    expect(flagAlbum.valid(move(at))).toBe(true);
    const end = parade(flags);
    if (end) {
      expect(flags.length).toBe(5);
      expect(new Set(parades[end].flags)).toEqual(new Set(flags));
      found.add(end);
    }
    if (!end && flags.length === 5) {
      expect(flagHint(flags)).toMatch(/raft/i);
      expect(flags.some(first => places.some(last =>
        parade(changeFlag(changeFlag(at, first), last).flags)))).toBe(true);
      swaps++;
    }
    for (const place of places) {
      const next = changeFlag(at,place);
      expect(flagAlbum.valid(move(next))).toBe(true);
      if (flags.includes(place)) expect(next.flags).toEqual(flags.filter(f=>f!==place));
      else if (flags.length === 5) expect(next).toBe(at);
      else {
        expect(next.flags).toEqual([...flags,place]);
        expect(next.step === 'parade').toBe(!!parade(next.flags));
      }
      checked++;
    }
  }
  expect(checked).toBe(840);
  expect(swaps).toBe(16);
  expect(found.size).toBe(5);
});

it('uses the two ends, starts a parade in either order and folds help away', () => {
  for (const [name,show] of Object.entries(parades)) {
    const [fifth,...rest] = show.flags;
    const result = changeFlag({ ...board(...rest.reverse()), count:true }, fifth);
    expect(result.step).toBe('parade');
    expect(result.count).toBeFalsy();
    expect(parade(result.flags)).toBe(name);
    expect(move(result).fields.book.parades).toEqual([name]);
  }
});

it('preserves a half filled raft on import and adds missing parades from an older tab exactly once', () => {
  const old = move({ step:'parade', flags:parades.speck.flags });
  const now = move(board('sunLeft','pearl'),old);
  const other = move({ step:'parade', flags:parades.leaf.flags },old);
  const restored = flagAlbum.restore(now,other) as FlagSave;
  expect(restored.fields.book).toEqual({ trail: now.fields.book.trail, parades:['speck','leaf'] });
  expect(flagAlbum.merge(now,other,flagAlbum.moveId(old))).toEqual(restored);
  expect(flagAlbum.restore(restored,other)).toBe(restored);
  expect(flagAlbum.restore(undefined,now)).toBe(now);
});

it('rejects malformed imports, duplicate flags, incomplete parades and unknown keys', () => {
  const at = move(board('sunLeft'));
  for (const bad of [
    { flags:['sunLeft','sunLeft'] }, { flags:['constructor'] }, { flags: 'speck' }, { step:'parade' },
    { flags:[...parades.leaf.flags,'sunRight'] }, { count:1 }, { step:'letter' }, { train:true },
    { flags:parades.sun.flags, step:'parade' }, { step:'__proto__' },
  ]) {
    const value = { ...at, fields:{ book:{ trail: { ...at.fields.book.trail, ...bad }, parades:[] } } };
    expect(flagAlbum.valid(value)).toBe(false);
    expect(flagAlbum.restore(at,value)).toBe(at);
  }
});
