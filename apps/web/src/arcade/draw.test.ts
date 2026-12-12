import { describe, expect, it } from 'vitest';
import { cam, foot, paint, targetAt, themes, tileAt } from './draw';
import { harbours, hidden, ladders, move, order, startRun, trail, type Point, type Run } from './games';
import type { Pen } from './pixels';

describe.each(harbours)('%s delivery', id => {
  it.each([0,1,2,3,4])('shows exactly what was collected on trail %i, even in the still ending', round => {
    const pen: Partial<Pen> = { save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, fillRect() {} };
    const { a,b,total } = order(id,round);
    for (const time of [0, .6, 1.2, 2, 2.5]) {
      let items = 0;
      themes[id].delivery(pen as Pen,time,total,(x,y,scale=1) => {
        items++;
        if (time===2.5) {
          const edge = 6*scale;
          expect(x>=edge && x<=256-edge && y>=edge && y<=144-edge).toBe(true);
        }
      });
      expect(items).toBe(a+b);
    }
  });
});

it('ignores empty sky and interprets a second tap in the visible camera frame', () => {
  const start = startRun('australia','jump');
  const target = targetAt(start,236,88,cam(start))!;
  expect(target.x).toBe(8);
  const jump = move(start,'australia',target).next;
  expect(targetAt(jump,236,88,cam(start)+2)).toBeUndefined();
  expect(targetAt(jump,56,7,cam(jump))).toBeUndefined();
  expect(targetAt(jump,236,91,cam(jump))?.x).toBe(10);
});

// Check every pixel in the painted target, including its edges. Return the
// centre tap so the test can play the move through the same input as a child.
function tap(run: Run, goal: Point, left: number, top: number, w: number, h: number) {
  expect(left >= 0 && top >= 0 && left + w <= 256 && top + h <= 144,
    `${run.game} from ${run.x} to ${goal.x} at ${left},${top} outside canvas`).toBe(true);
  for (let x = left; x < left+w; x++) for (let y = top; y < top+h; y++) {
    const hit = tileAt(run, x, y);
    if (hit.x !== goal.x || hit.y !== goal.y)
      expect.fail(`Tap ${x},${y} selected ${hit.x},${hit.y} instead of ${goal.x},${goal.y}`);
  }
  return tileAt(run, left + Math.floor(w/2), top + Math.floor(h/2));
}

for (const facing of [-1, 1] as const) describe.each(harbours)(`%s facing ${facing}`, id => {
  it('can tap every walkable maze tile and return to the start', () => {
    const run = { ...startRun(id, 'maze'), facing };
    order(id, 0).rows.forEach((row, y) => [...row].forEach((mark, x) => {
      if (mark === '#') return;
      const pos = foot('maze', { x, y });
      const target = tap(run, { x, y }, pos.x-10, pos.y-18, 21, 19);
      const there = move(run, id, target).next;
      expect(there).toMatchObject({ x, y });
      if (mark === '*') expect(there.secret).toBe(true);
      const start = foot('maze', run);
      expect(move(there, id, tileAt(there, start.x, start.y-9)).next).toMatchObject({ x: run.x, y: run.y });
    }));
  });

  it('maps both painted numbers to their ladders and the star on every floor', () => {
    for (let y = 0; y < 3; y++) {
      const run = { ...startRun(id, 'tower'), y, facing };
      const rung = ladders(id, 0, y);
      // Record the two sign frames from paint, independent of the input math.
      const signs: Point[] = [];
      const pen: Partial<Pen> = { save() {}, restore() {}, translate() {}, scale() {},
        fillRect(x: number, y: number, w: number, h: number) { if (w === 21 && h === 19) signs.push({ x, y }); },
      };
      paint(pen as Pen, id, run, undefined, false, 0);
      expect(signs).toHaveLength(2);
      signs.sort((a,b) => a.x-b.x).forEach((sign, i) => {
        const goal = { x: i ? 5 : 1, y }, pos = foot('tower', goal);
        const there = move(run, id, tap(run, goal, sign.x, sign.y, 21, 19)).next;
        expect(there).toMatchObject(goal);
        const up = move(there, id, tap(there, goal, pos.x-8, pos.y-29, 17, 29)).next;
        expect(up.y).toBe(goal.x === rung.x ? y+1 : y);
      });
      const goal = { x: rung.star, y }, pos = foot('tower', goal);
      expect(move(run, id, tap(run, goal, pos.x-5, pos.y-15, 11, 13)).next.secret).toBe(true);
    }
  });

  it('keeps all one, two and three space jumps visible and reversible after panning', () => {
    for (let x = 0; x <= 10; x++) for (const gap of [-3,-2,-1,1,2,3]) {
      const goal = { x: x+gap, y: 0 };
      if (goal.x < 0 || goal.x > 10) continue;
      const run = { ...startRun(id, 'jump'), x, facing };
      const pos = foot('jump', goal), centre = pos.x - cam(run);
      const there = move(run, id, tap(run, goal, centre-16, pos.y, 32, 26)).next;
      expect(there.x).toBe(goal.x);
      if (goal.x === hidden(id, 0)) {
        tap(run, goal, centre-5, pos.y-16, 11, 13);
        expect(there.secret).toBe(true);
      }
      if (trail(id, 0).slice(1).includes(goal.x)) tap(run, goal, centre-5, pos.y-30, 11, 19);
      const back = foot('jump', run);
      expect(move(there, id, tileAt(there, back.x-cam(there), back.y)).next.x).toBe(x);
    }
  });
});
