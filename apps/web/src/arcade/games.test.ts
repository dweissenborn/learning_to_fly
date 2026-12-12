import { describe, expect, it } from 'vitest';
import { cell, cleared, harbours, hidden, instruction, ladders, move, order, pathTo, recordMove, startRun, trail, validBook, type Move, type Point, type Run } from './games';

// Play a whole rotation and the first returning course on each island.
const rounds = Array.from({ length: harbours.length + 1 }, (_, i) => i);
it('rejects incomplete games without treating them as empty places to resume', () => {
  const book = { games:{}, stars:[], patches:[] };
  expect(validBook('home', { games:{}, stars:[] })).toBe(false);
  expect(validBook('home', { ...book, games:{ jump:{ ...startRun('home','jump'),x:11 } } })).toBe(false);
  expect(validBook('home', { ...book, games:{ maze:{ ...startRun('home','maze'),found:[0,0] } } })).toBe(false);
  expect(validBook('home', { ...book, games:{ tower:{ ...startRun('home','tower'),y:3 } } })).toBe(false);
});
it('merges two discoveries in one maze and keeps later trails safe from old tabs', () => {
  const start = startRun('home','maze');
  let book = recordMove({ games:{}, stars:[], patches:[] },move(start,'home',{ x:0,y:0 }).next);
  book = recordMove(book,move(start,'home',{ x:7,y:4 }).next);
  expect(book.games.maze?.found).toEqual([0,39]);
  expect(book.stars).toEqual(['maze']);
  book = recordMove(book,{ ...start, won:true });
  book = recordMove(book,start);
  expect(book.games.maze?.won).toBe(true);
  const later = startRun('home','maze',1);
  book = recordMove(recordMove(book,later),start);
  expect(book.games.maze).toEqual(later);
  expect(book.patches).toEqual(['maze']);
  expect(book.stars).toEqual(['maze']);
});
describe.each(harbours)('%s arcade', id => {
  function play(run: Run, action: Move | Point) {
    Object.freeze(run.found);
    if (typeof action === 'object') Object.freeze(action);
    const turn = move(Object.freeze(run), id, action);
    expect(validBook(id,recordMove({ games:{}, stars:[], patches:[] },turn.next))).toBe(true);
    return turn;
  }

  function finish(run: Run, secret: boolean) {
    expect(run).toMatchObject({ won: true, secret });
    expect(play(run, 'left').next).toEqual(run);
    const replay = startRun(id, run.game, run.round + 1);
    expect(replay).toMatchObject({ won: false, secret: false, step: 0, found: [], round: run.round + 1 });
    expect(cleared(replay)).toBe(true);
  }

  it.each(rounds)('delivers every parcel by arrows or taps in round %i', round => {
    const { rows, total, a, b } = order(id, round);
    const start = startRun(id, 'maze', round);
    const safe = rows.map(row => row.replace('*', '#'));
    let walk = start;
    expect(total).toBe(a + b);
    expect(play(start, 'left').next).toEqual(start);
    // Visit all five possible parcels, even those not needed for this order.
    for (const mark of '12345P') {
      const path = pathTo(safe, walk, p => safe[p.y][p.x] === mark);
      for (const p of path) {
        const direction = p.x < walk.x ? 'left' : p.x > walk.x ? 'right' : p.y < walk.y ? 'up' : 'down';
        walk = play(walk, direction).next;
        expect(cell(walk)).toBe(cell(p));
      }
      expect(rows[walk.y][walk.x]).toBe(mark);
      if (mark !== 'P') expect(walk.found.includes(cell(walk))).toBe(+mark <= total);
    }
    expect(new Set(walk.found).size).toBe(total);
    finish(walk, false);

    const tap = (mark: string) => {
      const y = rows.findIndex(row => row.includes(mark));
      return { x: rows[y].indexOf(mark), y };
    };
    expect(play(start, tap('#')).next).toEqual(start);
    let run = play(start, tap('P')).next;
    expect(run.won).toBe(false);
    run = play(run, tap('*')).next;
    for (let i = 0; i <= total && !run.won; i++) {
      const path = instruction(run, id).path!;
      const turn = play(run, path.at(-1)!);
      expect(turn.path).toEqual(path);
      run = turn.next;
    }
    finish(run, true);
  });

  it.each(rounds)('can climb by tapping or recover from every wrong ladder in round %i', round => {
    let direct = startRun(id, 'tower', round), retry = direct;
    const walk = (x: number) => {
      for (let i = 0; i < 6 && retry.x !== x; i++) retry = play(retry, x < retry.x ? 'left' : 'right').next;
      expect(retry.x).toBe(x);
    };
    for (let y = 0; y < 3; y++) {
      const { x, star, otherX, model, answer, other } = ladders(id, round, y);
      expect(answer).not.toBe(other);
      for (let col=0; col<=6; col++) {
        const hint = instruction({ ...retry, x:col },id).hint;
        expect(hint).toContain(col === x ? 'Climb now.' : col > x ? 'Walk left.' : 'Walk right.');
      }
      direct = play(play(direct, { x, y }).next, { x, y }).next;
      walk(star);
      walk(otherX);
      expect(play(retry, 'up')).toEqual({ next: retry, message: model });
      walk(x);
      retry = play(retry, 'up').next;
      expect([direct.y, retry.y]).toEqual([y+1, y+1]);
    }
    finish(direct, false);
    finish(retry, true);
  });

  it.each(rounds)('can turn back after a missed kite in round %i', round => {
    const course = trail(id, round);
    let direct = startRun(id, 'jump', round);
    let retry = play(play(direct, 'turn').next, 1).next;
    expect(retry).toMatchObject({ x: direct.x - direct.facing, step: 0 });
    for (const x of course.slice(1)) direct = play(direct, { x, y: 0 }).next;
    finish(direct, false);
    for (const target of [hidden(id, round), ...course.slice(1)]) {
      for (let i = 0; i < 4 && retry.x !== target; i++) {
        const gap = target - retry.x;
        if (Math.sign(gap) !== retry.facing) retry = play(retry, 'turn').next;
        retry = play(retry, Math.min(3, Math.abs(gap)) as 1 | 2 | 3).next;
      }
      expect(retry.x).toBe(target);
    }
    finish(retry, true);
  });
});
