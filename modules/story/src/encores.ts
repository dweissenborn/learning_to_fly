import data from './encores.json';
import { ADVENTURES, countWords, editionKey, type AdventureId, type Edition, type Pick } from './adventures';

export type IslandId = 'echo' | 'railband' | 'starmap' | 'sailplay' | 'seedpress' | 'drawer';
interface Trail { line: string; go: string; scene: string; mark: string }
export interface Invitation {
  id: IslandId; act: AdventureId; port: string; host: string; title: string; invite: string;
  opening: string; document: string; clue: string; trails: [Trail, Trail]; work: string;
  control: string; places: string[]; endings: [string, string, string]; replies: [string, string];
}
export const INVITATIONS = data as Invitation[];
export const invitation = (id: IslandId) => INVITATIONS.find(x => x.id === id)!;
export const actKey = (act: AdventureId, e: Edition) => act + '/' + editionKey(e);
export const voyageKey = (id: IslandId, e: Edition) => id + '/' + editionKey(e);
export interface PageMark { trail: Pick; amount: number }
export interface Voyage {
  id: IslandId; edition: Edition; step: 'read' | 'make' | 'kept';
  trail: Pick | null; amount: number; clue: boolean; help: boolean; propOpen?: boolean; pages: PageMark[];
}
export type Logbook = Record<string, Voyage>;

/** Cargo comes from the edition on stage, including a case with no loose prints. */
export function cargo(act: AdventureId, e: Edition) {
  const book = ADVENTURES.find(a => a.id === act)!;
  const size = book.make.plans[e.plan].size;
  const total = size * e.amount;
  const item = book.find.choices[e.find].item;
  const origin = { tune: ['the station window', 'the listening booth'], lantern: ['the cabin ceiling', 'the folded sail'], museum: ['the waiting room', 'the train'] }[act][e.ending];
  if (act === 'tune') return { n: total, line: 'From ' + origin + ' comes ' + item + '. You bring ' + countWords(e.amount, 'ticket') +
    ' with ' + countWords(size, 'tap') + ' on each. That makes ' + countWords(total, 'tap') + '.' };
  if (act === 'lantern') return { n: total / 2, line: 'You showed ' + item + ' on ' + origin + '. You bring ' + countWords(e.amount, 'strip') +
    ' with ' + countWords(size, 'pane') + ' on each. Your lantern has ' + countWords(total / 2, 'lit pane') + '.' };
  const left = size - e.amount;
  return { n: left, line: 'You took ' + item + ' to ' + origin + ' in the case with ' + countWords(size, 'pocket') + '. ' +
    (left ? left + (left === 1 ? ' loose copy is' : ' loose copies are') + ' still in your case.' : 'All the loose copies went to visitors. The print in the lid is still yours.') };
}

interface Row { label: string; filled: number; spaces: number }
interface Plan { min: number; max: number; rows: Row[]; line: string; sum: string; result: string }
const row = (label: string, filled: number, spaces = filled): Row => ({ label, filled, spaces });

export function islandPlan(v: Invitation, n: number, amount: number): Plan {
  if (v.id === 'echo' || v.id === 'starmap') {
    const rest = n - amount;
    return { min: 0, max: n, rows: [row(v.places[0], amount), row(v.places[1], rest)],
      line: v.places[0] + ' gets ' + amount + '. ' + v.places[1] + ' gets ' + rest + '.',
      sum: amount + ' + ' + rest + ' = ' + n, result: v.endings[amount === 0 ? 0 : rest === 0 ? 2 : 1] };
  }
  if (v.id === 'seedpress') {
    const total = n + amount * 2;
    return { min: 0, max: 3, rows: [row(v.places[0], n), ...Array.from({ length: amount }, (_, i) => row(v.places[1] + ' ' + (i + 1), 2))],
      line: 'You pack ' + (total === 1 ? '1 loose copy' : total + ' loose copies') + ' in the post bag. The print in the lid comes too.',
      sum: n + ' + ' + (amount * 2) + ' = ' + total, result: v.endings[Math.min(amount, 2)] };
  }
  if (v.id === 'drawer') {
    const labels = n + 1, pages = Math.ceil(labels / amount), empty = pages * amount - labels;
    return { min: 2, max: 3, rows: Array.from({ length: pages }, (_, i) => row('Page ' + (i + 1), Math.min(amount, labels - i * amount), amount)),
      line: countWords(labels, 'label') + (labels === 1 ? ' fits on ' : ' fit on ') + countWords(pages, 'page') + '. ' + (empty === 1 ? '1 pocket stays empty.' : empty + ' pockets stay empty.'),
      sum: labels + ' + ' + empty + ' = ' + (pages * amount) + ' pockets', result: v.endings[empty] };
  }
  const total = n * amount;
  return { min: 1, max: 3, rows: Array.from({ length: amount }, (_, i) => row(v.places[0] + ' ' + (i + 1), n)),
    line: v.id === 'railband' ? 'The band plays ' + countWords(total, 'tap') + ' in ' + countWords(amount, 'round') + '.'
      : 'The play has ' + countWords(total, 'spot') + ' across ' + countWords(amount, 'scene') + '.',
    sum: amount + ' × ' + n + ' = ' + total, result: v.endings[amount - 1] };
}

export function openVoyage(v: Invitation, edition: Edition): Voyage {
  const n = cargo(v.act, edition).n;
  return { id: v.id, edition, step: 'read', trail: null, clue: false, help: false, pages: [],
    amount: v.id === 'drawer' ? 2 : v.id === 'echo' || v.id === 'starmap' ? Math.floor(n / 2) : v.id === 'seedpress' ? 0 : 1 };
}

export function keepPage(v: Voyage): Voyage {
  if (v.trail === null) return v;
  const page = { trail: v.trail, amount: v.amount };
  return { ...v, step: 'kept', pages: [page, ...v.pages.filter(p => p.trail !== page.trail || p.amount !== page.amount)] };
}
