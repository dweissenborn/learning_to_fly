import { expect, it } from 'vitest';
import { crossing, land, readBoat, replies } from './ripplePlay';
import { rippleLetters, shores, type LetterId, type Shore } from './rippleStory';
import { rippleMove, start, validRipple, type RippleTrail } from './rippleSave';

const letters = Object.keys(rippleLetters) as LetterId[];
const destinations = Object.keys(shores) as Shore[];

it('every note needs both details, and each wrong boat matches just one', () => {
  const answers = new Set<number>();
  for (const letter of letters) {
    const { boats, answer, from } = rippleLetters[letter];
    answers.add(answer);
    const right = boats[answer];
    expect(rippleLetters[letter].clues.map(c => c.detail).sort()).toEqual(['charm','sail']);
    const start: RippleTrail = { letter, step: 'read', pad: from };
    expect(boats.filter(b => b.sail === right.sail)).toHaveLength(2);
    expect(boats.filter(b => b.charm === right.charm)).toHaveLength(2);
    boats.forEach((b, i) => {
      const fits = Number(b.sail === right.sail) + Number(b.charm === right.charm);
      expect(fits).toBe(i === answer ? 2 : 1);
      expect(readBoat(start,i)).toEqual(i === answer ? { ...start, step: 'route' } : { ...start, pick: i, hint: true });
    });
  }
  expect(answers.size).toBe(3);
});

it('counts gaps from the last actual landing on both routes, including overshoots', () => {
  for (const letter of letters) for (const shore of destinations) {
    const from = rippleLetters[letter].from, to = shores[shore].pad;
    const trip: RippleTrail = { letter, shore, step: 'hop', pad: from, count: true };
    for (let pad=1; pad<=8; pad++) {
      const move = land(trip, pad);
      if (pad === to) {
        expect(move).toEqual({ letter, shore, step: 'arrive', pad, jumpedFrom: from });
        continue;
      }
      expect(move).toEqual({ ...trip, pad, missed: true });
      const path = crossing(move.pad, shore);
      expect(path.steps.length).toBe(Math.abs(pad-to));
      expect(path.steps.at(-1)).toBe(to);
      expect(path.steps).not.toContain(pad);
      expect(path.steps.every((n,i) => n === pad + (i+1) * Math.sign(to-pad))).toBe(true);
      const done = land(move,to);
      expect(done.jumpedFrom).toBe(pad);
      const save = rippleMove(start,done,crypto.randomUUID(),100);
      expect(validRipple(save)).toBe(true);
      expect(save.fields.book.scenes).toEqual([letter+'-'+shore]);
      expect(land(done,1)).toBe(done);
    }
    for (const invalid of [0,9,1.5,NaN]) expect(land(trip,invalid)).toBe(trip);
  }
  expect(crossing(8,'cave')).toMatchObject({ words: '1 pad back', sum: '8 − 1 = 7', spoken: '8 minus 1 equals 7.' });
  expect(crossing(3,'reeds')).toMatchObject({ words: '2 pads ahead', sum: '3 + 2 = 5', spoken: '3 plus 2 equals 5.' });
});

it('opens the letters of the visited shores, in either order, and keeps them available', () => {
  expect(replies([])).toEqual(['map']);
  expect(replies(['map-reeds'])).toEqual(['map','reed']);
  expect(replies(['map-cave','echo-cave'])).toEqual(['map','echo']);
  expect(replies(['map-cave','echo-reeds'])).toEqual(letters);
  expect(replies(['map-reeds','reed-cave','duet-cave'])).toEqual(letters);
});
