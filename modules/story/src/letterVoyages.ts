import docks from './letterRoutes.json';
import { ADVENTURES, countWords, portName, type Edition, type Pick } from './adventures';
import { cargo, invitation, islandPlan, voyageKey, type IslandId, type PageMark } from './encores';
import type { BellSearch } from './bellBoat';

interface Route { to: string; request: string; job: string; scene: string }
export const DOCKS: Record<string, { letter: string; clue: string; routes: Route[]; atLanding: string[]; byPost: string }> = docks;
interface LetterOrigin { id: IslandId; edition: Edition; page: PageMark }
export interface LetterTrip extends LetterOrigin {
  from: string;
  step: 'read' | 'pack' | 'landed'; route: Pick | null; hand: number; clue: boolean; count: boolean;
  landing?: number; // A merged history can include later tides from a different device.
}
export interface Landing { letter: string; from: string; to: string; other: string; hand: number; post: number }
export interface Postbook { trips: Record<string, LetterTrip>; landings: Landing[]; bellSearches?: Record<number, BellSearch> }
export const emptyPostbook: Postbook = { trips: {}, landings: [] };
export const letterKey = (id: IslandId, edition: Edition, p: PageMark) => voyageKey(id, edition) + '/' + p.trail + '-' + p.amount;

/** Each new sheet copies the kept page. The original travels on, even if the case has no loose prints. */
export function parcel(t: LetterOrigin) {
  const v = invitation(t.id), source = cargo(v.act, t.edition), plan = islandPlan(v, source.n, t.page.amount);
  const book = ADVENTURES.find(a => a.id === v.act)!;
  const item = { tune: 'sound box', lantern: 'paper lantern', museum: 'pocket museum' }[v.act];
  const find = book.find.choices[t.edition.find].item;
  const marks = t.id === 'echo' || t.id === 'starmap' ? t.page.amount : plan.rows.reduce((sum, r) => sum + r.filled, 0);
  const unit = { echo: 'call tap', railband: 'tap', starmap: 'lit map pane', sailplay: 'spot', seedpress: 'loose print', drawer: 'label' }[t.id];
  const pattern = 'One stamp shows your ' + item + '. There is one more for each ' + unit + ' on your island page.';
  return { item, find, source: source.line, record: plan.line, marks, unit, total: 1 + marks, pattern };
}

export function openLetter(book: Postbook, id: IslandId, edition: Edition, page: PageMark): Postbook {
  const key = letterKey(id, edition, page);
  if (book.trips[key]) return book;
  const origin = { id, edition, page };
  const trip: LetterTrip = { ...origin, from: invitation(id).port, step: 'read', route: null,
    hand: Math.ceil(parcel(origin).total / 2), clue: false, count: false };
  return { ...book, trips: { ...book.trips, [key]: trip } };
}

export function planDelivery(key: string, t: LetterTrip): Landing | undefined {
  if (t.route === null) return;
  const routes = DOCKS[t.from].routes, total = parcel(t).total;
  return { letter: key, from: t.from, to: routes[t.route].to, other: routes[1 - t.route].to, hand: t.hand, post: total - t.hand };
}

export function land(book: Postbook, key: string): Postbook {
  const t = book.trips[key];
  if (t?.step !== 'pack') return book;
  const delivery = planDelivery(key, t);
  if (!delivery) return book;
  return { ...book, trips: { ...book.trips, [key]: { ...t, step: 'landed' } }, landings: [...book.landings, delivery] };
}

/** Reopen the same tide for the letter, its bell boat and the next sailing. */
export function lastLanding(book: Postbook, key: string) {
  const trip = book.trips[key];
  if (trip.step !== 'landed') return book.landings.findLast(d => d.letter === key && d.to === trip.from);
  if (trip.landing !== undefined) return book.landings[trip.landing];
  return book.landings.findLast(d => d.letter === key);
}

export function nextLetter(book: Postbook, key: string): Postbook {
  const t = book.trips[key];
  if (t?.step !== 'landed') return book;
  const last = lastLanding(book, key);
  if (!last) return book;
  const { landing: _landing, ...trip } = t;
  return { ...book, trips: { ...book.trips, [key]: { ...trip, from: last.to, step: 'read', route: null,
    hand: Math.ceil(parcel(t).total / 2), clue: false, count: false } } };
}

export function memoryLine(book: Postbook, d: Landing, port: string) {
  const box = parcel(book.trips[d.letter]);
  if (port === d.to) return 'You brought the ' + box.item + ' with ' + box.find + ' from ' + portName(d.from) + '. ' +
    (d.hand ? 'You left ' + countWords(d.hand, 'picture stamp') + ' here.' : 'You showed us the original. All the stamps went by post.');
  return 'Our post from ' + portName(d.from) + ' held ' + countWords(d.post, 'picture stamp') + ' from the ' + box.item + ' with ' + box.find + '.';
}

export const atPort = (d: Landing, port: string) => d.to === port || (d.other === port && d.post > 0);

export function firstVisitLine(t: LetterTrip) {
  const v = invitation(t.id), box = parcel(t);
  return 'You brought the ' + box.item + ' with ' + box.find + ' to ' + v.trails[t.page.trail].mark + '.';
}
