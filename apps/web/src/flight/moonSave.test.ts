import { expect, it } from 'vitest';
import { mergeMoon, moonAlbum, moonMove, moveId, start, validMoon, type MoonSave, type MoonTrail } from './moonSave';
import { rippleAlbum, validRipple } from './rippleSave';

const play = (trail: MoonTrail, from: MoonSave = start) => moonMove(from, trail, crypto.randomUUID(), 10);

it('keeps an arch hint or an unfinished count without unlocking a show', () => {
  expect(start.fields.book).toEqual({ trail: { bridge: 'pond', step: 'arch' }, shows: [] });
  for (const trail of [
    { step: 'arch', bridge: 'pond', wet: 'shell' },
    { step: 'arch', bridge: 'sea', wet: 'leaf' },
    { step: 'fill', bridge: 'pond', arch: 'leaf', group: 8, count: true },
    { step: 'fill', bridge: 'sea', arch: 'shell' },
  ] as const) {
    const save = play(trail);
    expect(validMoon(save)).toBe(true);
    expect(save.fields.book).toEqual({ trail, shows: [] });
  }
});

it('collects each dry arch once, keeping every valid choice of how many bats wave', () => {
  let save = start;
  for (const [bridge, arch, group] of [
    ['pond', 'leaf', 3], ['pond', 'moon', 4], ['sea', 'shell', 2], ['sea', 'moon', 5],
  ] as const) {
    const show = { bridge, arch, group, step: 'show' } as const;
    save = play(show, save);
    expect(validMoon(save)).toBe(true);
    for (let wave = 1; wave <= group; wave++) {
      const next = play({ ...show, wave }, save);
      expect(validMoon(next)).toBe(true);
      save = mergeMoon(save, next, moveId(save));
      expect(save.fields.book.trail.wave).toBe(wave);
    }
    expect(validMoon(play({ ...show, wave: group + 1 }, save))).toBe(false);
  }
  expect(save.fields.book.shows).toEqual(['pond-leaf', 'pond-moon', 'sea-shell', 'sea-moon']);
});

it('keeps a newer trial group when another tab or the same backup adds a show', () => {
  const old = play({ bridge: 'sea', arch: 'moon', step: 'show', group: 5, wave: 4 });
  const active = play({ bridge: 'pond', arch: 'leaf', step: 'fill', group: 1, count: true }, old);
  const other = play({ bridge: 'pond', arch: 'moon', step: 'show', group: 4 }, old);
  const restored = mergeMoon(active, other, moveId(old));
  expect(restored.fields.book).toEqual({ trail: active.fields.book.trail, shows: ['sea-moon', 'pond-moon'] });
  expect(moonAlbum.restore(active, other)).toEqual(restored);
  expect(moonAlbum.restore(restored, other)).toBe(restored);
  expect(moonAlbum.restore(undefined, other)).toBe(other);
});

it('reads the published Ripple format and isolates both albums', () => {
  const ripple = { page: '', ts: 1234, fields: { move: crypto.randomUUID(), book: {
    trail: { letter: 'echo', step: 'hop', shore: 'reeds', pad: 4, missed: true }, scenes: ['map-cave'],
  } } };
  const moon = play({ bridge: 'pond', arch: 'leaf', step: 'show', group: 3 });
  expect(validRipple(ripple)).toBe(true);
  expect(validMoon(ripple)).toBe(false);
  expect(validRipple(moon)).toBe(false);
  expect(rippleAlbum.restore(undefined, ripple)).toBe(ripple);
  expect(rippleAlbum.restore(ripple, moon)).toBe(ripple);
  expect(moonAlbum.restore(moon, ripple)).toBe(moon);
});

it('skips wet shows, forged keys, missing endings and invalid quantities', () => {
  const show = play({ bridge: 'pond', arch: 'leaf', step: 'show', group: 3 });
  const { trail } = show.fields.book;
  for (const patch of [
    { arch: 'shell' }, { bridge: 'constructor' }, { arch: '__proto__' }, { group: 4 }, { wave: 0 },
    { wave: 1.5 }, { step: 'arch', wet: 'leaf', arch: undefined, group: undefined },
    { step: 'fill', group: 0 }, { step: 'fill', group: 9 }, { step: 'fill', group: 2.5 },
  ]) expect(validMoon(play({ ...trail, ...patch } as MoonTrail))).toBe(false);
  for (const shows of [[], ['pond-shell'], ['pond-leaf', 'pond-leaf'], ['pond-leaf', 'sea-leaf']]) {
    expect(validMoon({ ...show, fields: { book: { trail, shows } } })).toBe(false);
  }
});
