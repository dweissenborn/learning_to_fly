import { encounters } from '../islands/atlas';
import { stories, type Rung } from './clues';

export const cartridges = ['maze','tower','jump'] as const;
export type Game = typeof cartridges[number];
export const games: Record<Game, { title: string; call: string; badge: string }> = {
  maze: { title: 'Pocket Post', call: 'Find a path. Pack a parcel.', badge: 'Wing' },
  tower: { title: 'Treetop Lift', call: 'Read the signs. Climb to the bell.', badge: 'Bell' },
  jump: { title: 'Cloud Hop', call: 'Jump between number islands.', badge: 'Kite' },
};
const original = ['home', 'gull', 'reef', 'airfield', 'australia'];
const branches = ['cape', 'fossil', 'rail', 'star'];
export const harbours = [...original, ...branches];
export const playable = (id: string) => harbours.includes(id);

export type Point = { x: number; y: number };
export type Run = Point & {
  game: Game; round: number; step: number; facing: 1 | -1; found: number[];
  secret: boolean; won: boolean;
};
export type Move = 'left' | 'right' | 'up' | 'down' | 'turn' | 1 | 2 | 3;
export type Turn = { next: Run; message?: string; path?: Point[] };
export type GameBook = { games: Partial<Record<Game, Run>>; patches: Game[]; stars: Game[] };
export const cleared = (run?: Run) => !!run && (run.won || run.round > 0);

// A damaged game entry in an otherwise useful backup must not break the
// island menu. Other records in the same file can still be imported.
export function validBook(id: string, value: unknown): value is GameBook {
  const book = value as GameBook;
  if (!playable(id) || !book?.games || typeof book.games !== 'object' || Array.isArray(book.games)) return false;
  for (const list of [book.patches,book.stars]) {
    if (!Array.isArray(list) || !list.every(k => cartridges.includes(k)) || new Set(list).size !== list.length) return false;
  }
  return cartridges.every(key => {
    const run = book.games[key];
    if (run === undefined) return true;
    if (run?.game !== key || ![run.round,run.step,run.x,run.y].every(n => Number.isSafeInteger(n) && n >= 0)
      || ![1,-1].includes(run.facing) || typeof run.secret !== 'boolean' || typeof run.won !== 'boolean'
      || !Array.isArray(run.found) || new Set(run.found).size !== run.found.length) return false;
    if (key === 'tower') return run.x <= 6 && run.y <= 3 && run.won === (run.y === 3);
    if (key === 'jump') return run.x <= 10 && run.step <= 3 && run.won === (run.step === 3);
    const { rows,total } = order(id,run.round);
    return open(rows,run.x,run.y) && run.found.every(n => Number.isInteger(n) && parcel(rows[Math.floor(n/9)]?.[n%9],total));
  });
}

// A later turn in another tab can add discoveries, never undo them. Within a
// trail, position is free. Only completed floors and lifted kites go one way.
export function recordMove(book: GameBook, run: Run): GameBook {
  const key = run.game, prior = book.games[key];
  let latest = run;
  if (prior && prior.round > run.round) latest = prior;
  if (prior && prior.round === run.round) {
    const ahead = prior.won || prior.step > run.step || (key === 'tower' && prior.y > run.y);
    latest = { ...(ahead ? prior : run), secret: prior.secret || run.secret,
      found: [...new Set([...prior.found, ...run.found])] };
  }
  const add = (list: Game[]) => list.includes(key) ? list : [...list,key];
  return {
    games: { ...book.games, [key]: latest },
    patches: cleared(run) ? add(book.patches) : book.patches,
    stars: run.secret ? add(book.stars) : book.stars,
  };
}

export const directions: Record<'left'|'right'|'up'|'down', Point> = {
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
};

// The same route can be taken at any pace, one square or one destination at a time.
// Each map has five possible parcels, a hidden star and an open postbox.
const mazes = [
  ['1..#..3.P', '.#.#.#.#.', '..4..#5..', '.###.#.#.', 'S..2...*.'],
  ['..4...#.P', '.###.3#..', '.1..#..5.', '.#..#.#.#', 'S#2...*..'],
  ['2..5....P', '.#.####..', '.*..4..#3', '#.#.#..#.', 'S.1.#....'],
  ['.13....#P', '.#.###.#.', '.#..*#..4', '5..#...#.', 'S#2..#...'],
  ['..1.#..2P', '.##...##.', '5.*.#4...', '.##.#.##.', 'S..3.....'],
  ['.2...#*#P', '.#.#.#.#.', '1#4..3.#5', '.#.###.#.', 'S........'],
  ['5..#..3#P', '.#.#.###.', '.1...2..4', '###.###.#', 'S.......*'],
  ['.1.....#P', '.###.#.#.', '.5..*#..3', '.#.#.###.', 'S.2...4..'],
  ['*2.....4P', '.#.###.##', '...5.3...', '.#.#.#.#.', 'S..1.....'],
];
const orders = {
  home: { item: 'shells', spare: 'leaves', use: 'Milo strings a shell chime. Listen to the tide!' },
  gull: { item: 'berries', spare: 'shells', use: 'Skip rolls a berry down the hill. A picnic for the pups!' },
  reef: { item: 'shells', spare: 'berries', use: 'Speck fits the shells into a tiny staircase out of the pool.' },
  airfield: { item: 'leaves', spare: 'berries', use: 'Tuft folds the leaves into little gliders. Up they go!' },
  australia: { item: 'leaves', spare: 'shells', use: 'Gumnut tucks the leaves into a soft pillow. One sleepy smile!' },
  cape: { item: 'leaves', spare: 'berries', use: 'Flick ties the leaves to a kite. Its tail swishes like a fox’s tail!' },
  fossil: { item: 'shells', spare: 'leaves', use: 'Zig presses the shells into clay. A trail of curls!' },
  rail: { item: 'berries', spare: 'shells', use: 'Rusty packs the berries on his acorn train. Next stop, the picnic!' },
  star: { item: 'leaves', spare: 'berries', use: 'Fern spreads the leaves like a wing. A fan for a warm night!' },
} as const;
// Saved cells and jumps depend on the original five-map rotation. The
// four branches have a separate rotation so no existing course shifts.
function index(id: string, round: number) {
  const i = original.indexOf(id);
  return i >= 0 ? (i + round) % original.length
    : original.length + (branches.indexOf(id) + round) % branches.length;
}
export function order(id: string, round: number) {
  const i = index(id, round);
  const pairs = [[2,1], [1,1], [2,2], [3,2], [3,1], [1,2], [2,2], [2,3], [1,1]];
  const [a,b] = pairs[i];
  return { ...orders[id as keyof typeof orders], a, b, total: a + b, rows: mazes[i] };
}
export const open = (rows: string[], x: number, y: number) => !!rows[y]?.[x] && rows[y][x] !== '#';
export const cell = (p: Point) => p.y * 9 + p.x;
export const parcel = (mark: string, total: number) => +mark >= 1 && +mark <= total;

// Breadth first search is used for both the optional hint and tap-to-walk.
// A child can always backtrack. A route can never pass through a wall.
export function pathTo(rows: string[], from: Point, goal: (p: Point) => boolean): Point[] {
  const queue: { p: Point; path: Point[] }[] = [{ p: from, path: [] }];
  const seen = new Set([cell(from)]);
  for (const { p, path } of queue) {
    if (goal(p)) return path;
    for (const d of Object.values(directions)) {
      const next = { x: p.x+d.x, y: p.y+d.y };
      if (!open(rows, next.x,next.y) || seen.has(cell(next))) continue;
      seen.add(cell(next));
      queue.push({ p: next, path: [...path, next] });
    }
  }
  return [];
}

function collect(run: Run, id: string, target: Point): Turn {
  const { rows, total, spare } = order(id, run.round);
  const path = pathTo(rows,run,p => p.x === target.x && p.y === target.y);
  if (!path.length) return { next: run, message: 'Try an open path.' };
  const found = [...run.found];
  let secret = run.secret;
  for (const p of path) {
    const mark = rows[p.y][p.x];
    if (parcel(mark, total) && !found.includes(cell(p))) found.push(cell(p));
    if (mark === '*') secret = true;
  }
  const mark = rows[target.y][target.x];
  const won = mark === 'P' && found.length === total;
  const next = { ...run, ...target, found, secret, facing: target.x === run.x ? run.facing : target.x > run.x ? 1 as const : -1 as const, won };
  const message = secret && !run.secret ? 'You found a star! It rides along.' :
    mark === 'P' && !won ? 'Almost there. Find ' + (total - found.length) + ' more.' :
    +mark > total ? 'Leave the ' + spare + ' for another trip.' : '';
  return { next, path, message };
}

const signs: Rung[] = [
  { clue: 'Take the ladder with the smaller number.', model: '2 comes before 5. Look for 2.', answer: 2, other: 5 },
  { clue: 'Two chicks need a lift. One more joins them. Find their total.', model: 'Start at 2. Count one more to 3.', answer: 3, other: 1 },
  { clue: 'Use the number between 4 and 6.', model: 'Count 4, 5, 6. Take 5.', answer: 5, other: 7 },
  { clue: 'Four birds land. Two fly off. How many stay?', model: 'Count back from 4. Say 3, 2.', answer: 2, other: 6 },
  { clue: 'Find the number just before 8.', model: '7 comes just before 8. Take 7.', answer: 7, other: 9 },
  { clue: 'Climb the ladder with the bigger number.', model: '6 is more than 3. Look for 6.', answer: 6, other: 3 },
  { clue: 'Two nests each have 2 eggs. Find the total.', model: '2 in one nest and 2 in the other. Count 2, 4.', answer: 4, other: 2 },
  { clue: 'Pick the ladder that shows five.', model: 'Five is written 5.', answer: 5, other: 3 },
  { clue: 'Eight bells ring. Two go quiet. How many still ring?', model: 'Count back 2 from 8. Say 7, 6.', answer: 6, other: 10 },
];
export function ladders(id: string, round: number, floor: number) {
  const i = index(id,round);
  const sign = floor === 1 ? stories[id][round % stories[id].length] : signs[(2*i + 3*floor + round) % signs.length];
  // Reopening keeps the same signs. Alternating sides or following the star
  // can't reliably answer new clues.
  const routes = ['LRL','RRL','LLR','RLR','LRR','RLL'];
  const left = routes[(harbours.indexOf(id)+round) % routes.length][floor] === 'L';
  return { ...sign, x: left ? 1 : 5, otherX: left ? 5 : 1, star: (i+floor+round) % 2 === 0 ? 6 : 0 };
}

function climb(run: Run, id: string, x: number, up: boolean): Turn {
  const rung = ladders(id,run.round,run.y);
  if (up) {
    if (run.x !== rung.x) return { next: run, message: run.x === rung.otherX ? rung.model : 'Walk to a ladder first.' };
    return { next: { ...run, y: run.y + 1, won: run.y === 2 } };
  }
  if (x < 0 || x > 6 || x === run.x) return { next: run };
  const secret = run.secret || x === rung.star;
  return { next: { ...run, x, facing: x > run.x ? 1 : -1, secret },
    message: secret && !run.secret ? 'You found the star behind the leaves!' : '' };
}

const trails = [
  [1,3,6,5], [2,5,7,9], [3,1,4,7], [4,6,9,7], [5,8,6,9],
  [6,9,7,10], [8,5,3,4], [7,4,5,2], [9,7,4,6],
];
export const trail = (id: string, round: number) => trails[index(id,round)];
export const hidden = (id: string, round: number) => [4,6,5,8,7,8,6,6,8][index(id,round)];

function leap(run: Run, id: string, by: number): Turn {
  const x = run.x + by;
  if (x < 0 || x > 10) return { next: run, message: 'Stay between 0 and 10. Try a shorter hop or turn.' };
  const onTarget = x === trail(id,run.round)[run.step+1];
  const step = run.step + Number(onTarget);
  const secret = run.secret || x === hidden(id,run.round);
  const message = secret && !run.secret ? 'A secret platform! You found a star.' : onTarget ? 'A kite took off!' : 'Safe landing on ' + x + '. Keep exploring.';
  return { next: { ...run, x, secret, step, won: step === 3 }, message };
}

export function startRun(id: string, game: Game, round = 0): Run {
  const course = trail(id,round);
  return { game, round, found: [], secret: false, step: 0, won: false,
    x: game === 'maze' ? 0 : game === 'tower' ? 3 : course[0],
    y: game === 'maze' ? 4 : 0, facing: game === 'jump' && course[1] < course[0] ? -1 : 1 };
}

export function move(run: Run, id: string, action: Move | Point): Turn {
  if (run.won) return { next: run };
  if (run.game === 'maze') {
    if (typeof action === 'object') return collect(run,id,action);
    if (typeof action === 'string' && action !== 'turn') {
      const d = directions[action];
      return collect(run,id,{ x: run.x + d.x, y: run.y + d.y });
    }
  } else if (run.game === 'tower') {
    if (typeof action === 'object') return climb(run,id,action.x,action.x === run.x);
    if (action === 'up') return climb(run,id,run.x,true);
    if (action === 'left' || action === 'right') return climb(run,id,run.x + directions[action].x,false);
  } else {
    if (typeof action === 'object') {
      const gap = action.x - run.x;
      if (!gap || Math.abs(gap) > 3) return { next: run, message: 'Hop 1, 2 or 3 spaces at a time.' };
      return leap({ ...run, facing: gap < 0 ? -1 : 1 },id,gap);
    }
    if (typeof action === 'number') return leap(run,id,run.facing*action);
    const facing = action === 'turn' ? -run.facing : action === 'left' ? -1 : action === 'right' ? 1 : run.facing;
    return { next: { ...run, facing: facing as 1 | -1 } };
  }
  return { next: run };
}

export function instruction(run: Run, id: string) {
  const name = encounters[id].friend.split(' ')[0], { x,y,step } = run;
  if (run.game === 'maze') {
    const { a,b,rows,total,item,use } = order(id,run.round), count = run.found.length;
    const full = count === total;
    const goal = (p: Point) => full ? rows[p.y][p.x] === 'P' : parcel(rows[p.y][p.x],total) && !run.found.includes(cell(p));
    const path = pathTo(rows,run,goal), first = path[0];
    const dir = !first ? '' : first.x < x ? 'left' : first.x > x ? 'right' : first.y < y ? 'up' : 'down';
    return {
      note: full ? 'All packed! Take the path to the red postbox.' : 'Find ' + item + ' for ' + name + '. Take ' + a + ', then ' + b + ' more. Bring them to the red postbox.',
      hint: (full ? '' : a + ' + ' + b + ' = ' + total + '. ') + 'Go ' + dir + '. Follow the dots.',
      progress: count + ' of ' + total + ' ' + item, path, ending: use,
    };
  }
  if (run.game === 'tower') {
    const rung = ladders(id, run.round, Math.min(y,2));
    return {
      note: rung.clue, hint: rung.model + (x === rung.x ? ' Climb now.' : ' Walk ' + (x < rung.x ? 'right.' : 'left.')),
      progress: 'Ladders climbed · ' + y + ' of 3', ending: 'Ding! ' + name + ' rings the treetop bell. A flock of birds takes flight.',
    };
  }
  const course = trail(id,run.round), start = course[Math.min(step,2)], end = course[Math.min(step+1,3)];
  const way = end > start ? 'right' : 'left';
  const length = Math.abs(end - start);
  return { note: 'The next kite is ' + length + (length === 1 ? ' space ' : ' spaces ') + way + ' of ' + start + '. Land there to lift it.',
    hint: start + (end > start ? ' + ' : ' − ') + length + ' = ' + end + '. From ' + x + ', hop ' + Math.min(3, Math.abs(x - end)) + (x < end ? ' right.' : ' left.'),
    progress: 'Kites flying · ' + step + ' of 3', ending: 'The third kite lifts ' + name + ' into the clouds. Look down at the island!' };
}
