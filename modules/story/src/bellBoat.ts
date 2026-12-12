import story from './bellBoat.json';
import { countWords, type Pick } from './adventures';
import type { Landing, Postbook } from './letterVoyages';
import { moveCargo, openCargo, type BellCargo, type CargoMove } from './bellCargo';

interface StampFind { open: string; one: string; more: string }
interface BellPort {
  hand: StampFind; post: StampFind; both: { open: string; scene: string };
  lookout: string; counting: string; shore: string; found: string; ring: string;
}
export const BELL_PORTS: Record<string, BellPort> = story.ports;
export const BELL = story;
// The order of these tide cards belongs to saved voyages, independently of edits to the story text.
const chartPorts = ['reef', 'rail', 'star', 'cape', 'nursery', 'fossil'];

export function stampStock(landings: Landing[], port: string) {
  let hand = 0, post = 0;
  for (const d of landings) {
    if (d.to === port) hand += d.hand;
    if (d.other === port) post += d.post;
  }
  return { hand, post };
}

export function stampFinds(port: string, stock: ReturnType<typeof stampStock>) {
  const place = BELL_PORTS[port];
  if (!place) return [];
  const finds = (['hand', 'post'] as const).filter(way => stock[way] > 0).map(way => ({
    open: place[way].open, lines: [place[way].one, ...(stock[way] > 1 ? [place[way].more] : [])],
  }));
  if (stock.hand && stock.post) finds.push({ open: place.both.open, lines: [place.both.scene] });
  return finds;
}

export interface DockCard { port: string; sign: Pick; number: number }

export interface BellView { page: 'bell'; index: number; tide?: Landing & { occurrence: number } }

// The same letter can make the same crossing more than once. An index alone is local
// to one device's log. Keep it for old readers and use the crossing after a merge.
export function sameCrossing(a: Landing, b: Landing) {
  return a.letter === b.letter && a.from === b.from && a.to === b.to &&
    a.other === b.other && a.hand === b.hand && a.post === b.post;
}

export function bellView(landings: Landing[], index: number): BellView {
  const d = landings[index];
  let occurrence = 0;
  for (let i = 0; i < index; i++) if (sameCrossing(d, landings[i])) occurrence++;
  return { page: 'bell', index, tide: { ...d, occurrence } };
}

export function bellIndex(landings: Landing[], view: BellView) {
  const { tide } = view;
  if (!tide) return view.index;
  let n = 0;
  return landings.findIndex(d => sameCrossing(d, tide) && n++ === tide.occurrence);
}

/** These four tide cards stay with their original sailing, even when later post changes an island. */
export function bellTrail(d: Landing) {
  const sign: Pick = d.hand >= d.post ? 0 : 1;
  const rub = d.post >= 2 && ['reef', 'rail', 'fossil'].includes(d.other);
  const number = rub ? d.post - 2 : d.post + 2;
  const low = number - number % 2;
  const cards: DockCard[] = chartPorts.filter(port => port !== d.to && port !== d.other)
    .map((port, i) => ({ port, sign: (i % 2) as Pick, number: low + Math.floor(i / 2) }));
  const seen = d.post ? 'Your post brought ' + countWords(d.post, 'stamp') + '.' : 'No stamps came by post this time.';
  const tally = seen + ' The skipper drew one dot for each stamp.' +
    (rub ? ' Then he rubbed out two dots. The dots left give the dock number.' :
      ' Then he drew two more dots for his two oars. All the dots give the dock number.');
  const sum = d.post + (rub ? ' − 2 = ' : ' + 2 = ') + number;
  return { sign, number, rub, cards, tally, sum, mooring: cards.find(c => c.sign === sign && c.number === number)!.port };
}

export interface BellSearch {
  step: 'letters' | 'chart' | 'shore' | 'cargo'; port: string | null; visits: string[]; hint: boolean; count: boolean; pocket: boolean; rang: boolean;
  cargo?: BellCargo;
}
export const newSearch: BellSearch = { step: 'letters', port: null, visits: [], hint: false, count: false, pocket: false, rang: false };
export type SearchMove = 'open' | 'letters' | 'chart' | 'hint' | 'count' | 'pocket' | 'ring' | 'boat' | { sail: string } | { cargo: CargoMove };

export function moveSearch(book: Postbook, index: number, move: SearchMove): Postbook {
  const d = book.landings[index];
  if (!d) return book;
  const saved = book.bellSearches?.[index], s = saved ?? newSearch;
  let next = s;
  if (typeof move === 'object' && 'cargo' in move) {
    if (!s.rang || (s.step !== 'cargo' && move.cargo !== 'open')) return book;
    const cargo = moveCargo(s.cargo ?? openCargo(book, d), d, move.cargo);
    if (s.step === 'cargo' && cargo === s.cargo) return book;
    next = { ...s, step: 'cargo', cargo };
  } else if (typeof move === 'object') {
    if (s.step !== 'chart' || !bellTrail(d).cards.some(c => c.port === move.sail)) return book;
    next = { ...s, step: 'shore', port: move.sail, visits: s.visits.includes(move.sail) ? s.visits : [...s.visits, move.sail] };
  } else if (move === 'ring') {
    if (s.step !== 'shore' || s.rang || s.port !== bellTrail(d).mooring) return book;
    next = { ...s, rang: true, cargo: openCargo(book, d) };
  } else if (move === 'boat' && s.step === 'cargo') {
    next = { ...s, step: 'shore', port: bellTrail(d).mooring };
  } else if (move === 'count' || move === 'hint' || move === 'pocket') {
    next = { ...s, [move]: !s[move] };
  } else if (move === 'letters' || move === 'chart') {
    next = { ...s, step: move };
  }
  if (next === saved) return book;
  return { ...book, bellSearches: { ...book.bellSearches, [index]: next } };
}
