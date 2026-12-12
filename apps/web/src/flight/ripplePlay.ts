import { rippleLetters, shores, type LetterId, type Shore } from './rippleStory';
import type { RippleTrail, SceneId } from './rippleSave';

export function replies(seen: SceneId[]) {
  const reeds = seen.some(id => id.endsWith('-reeds'));
  const cave = seen.some(id => id.endsWith('-cave'));
  const available: LetterId[] = ['map'];
  if (reeds) available.push('reed');
  if (cave) available.push('echo');
  if (reeds && cave) available.push('duet');
  return available;
}

export function readBoat(trail: RippleTrail, pick: number): RippleTrail {
  const note = rippleLetters[trail.letter];
  return pick === note.answer
    ? { letter: trail.letter, pad: note.from, step: 'route' }
    : { ...trail, pick, hint: true };
}

// The clue describes a displacement, not an answer button. Count again
// from the pad the player actually reached, even after an overshoot.
export function crossing(from: number, shore: Shore) {
  const to = shores[shore].pad, distance = Math.abs(to - from);
  const right = to > from;
  const steps = Array.from({ length: distance }, (_,i) => from + (right ? i+1 : -1-i));
  const words = distance + (distance === 1 ? ' pad' : ' pads') + (right ? ' ahead' : ' back');
  return { to, steps, words, arrow: right ? '→' : '←', direction: right ? 'right' : 'left',
    spoken: from + (right ? ' plus ' : ' minus ') + distance + ' equals ' + to + '.',
    sum: from + (right ? ' + ' : ' − ') + distance + ' = ' + to };
}

export function land(trail: RippleTrail, pad: number): RippleTrail {
  if (trail.step !== 'hop' || !trail.shore || pad < 1 || pad > 8 || !Number.isInteger(pad)) return trail;
  const { letter, shore } = trail;
  if (pad === shores[shore].pad) return { letter, shore, step: 'arrive', pad, jumpedFrom: trail.pad };
  return { ...trail, pad, missed: true };
}
