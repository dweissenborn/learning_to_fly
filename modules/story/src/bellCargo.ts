import type { ReefMail } from '@wayfinder/web/host';
import projects from './bellCargo.json';
import type { Pick } from './adventures';
import type { Landing, Postbook } from './letterVoyages';

export const PROJECTS: Record<string, typeof projects.reef> = projects;
export type Pair = [number, number];
export interface BellCargo {
  page: 'requests' | 'pack' | 'map' | 'visit';
  held: Pair; loads: Pair; sent: boolean; count: boolean; visits: string[]; port: string | null;
}
export type CargoMove = 'open' | 'requests' | 'pack' | 'count' | 'send' | 'map'
  | { bin: Pick; change: 1 | -1 | 'rest' } | { visit: string };

export function islandStock(book: Postbook, port: string) {
  let boards = 0, boats = 0;
  book.landings.forEach((d, i) => {
    const cargo = book.bellSearches?.[i]?.cargo;
    if (!cargo?.sent || (port !== d.to && port !== d.other)) return;
    boards += cargo.loads[port === d.to ? 0 : 1];
    boats++;
  });
  return { boards, boats };
}

// A shelved plan, a letter with no stamp at Reef and an unsent load
// are all possible. None of them proves that anything was received.
export function readReefMail(fields: Readonly<Record<string,unknown>>): ReefMail {
  const book = fields.islandLetterVoyages as Postbook | undefined;
  if (!Array.isArray(book?.landings)) return {};
  let boards = 0;
  const mail: ReefMail = {};
  book.landings.forEach((d, i) => {
    const shore = d?.to === 'reef' ? 0 : d?.other === 'reef' ? 1 : -1;
    if (shore < 0) return;
    if (d.from === 'cape') {
      const n = shore === 0 ? d.hand : d.post;
      if (Number.isSafeInteger(n) && n > 0) mail.stamp = shore === 0 ? 'hand' : 'post';
    }
    const cargo = book.bellSearches?.[i]?.cargo;
    if (cargo?.sent !== true || !Array.isArray(cargo.loads)) return;
    const load = cargo.loads[shore === 0 ? 0 : 1];
    if (Number.isSafeInteger(load) && load > 0) boards += load;
  });
  if (boards >= PROJECTS.reef.size) mail.raft = true;
  return mail;
}

export function openCargo(book: Postbook, d: Landing): BellCargo {
  // The letters keep the stock their writers saw, even if another tide delivers first.
  const held = (port: string) => islandStock(book, port).boards % PROJECTS[port].size;
  return { page: 'requests', held: [held(d.to), held(d.other)], loads: [0, 0],
    sent: false, count: false, visits: [], port: null };
}

export function cargoPlan(d: Landing, cargo: BellCargo) {
  const needs: Pair = [PROJECTS[d.to].size - cargo.held[0], PROJECTS[d.other].size - cargo.held[1]];
  const total = needs[0] + needs[1];
  return { needs, total, aboard: total - cargo.loads[0] - cargo.loads[1] };
}

export function moveCargo(c: BellCargo, d: Landing, move: CargoMove): BellCargo {
  if (move === 'open') return c;
  if (move === 'requests') return { ...c, page: 'requests' };
  if (move === 'pack') return c.sent ? c : { ...c, page: 'pack' };
  if (move === 'map') return c.sent ? { ...c, page: 'map' } : c;
  if (typeof move === 'object' && 'visit' in move) {
    if (!c.sent || (move.visit !== d.to && move.visit !== d.other)) return c;
    return { ...c, page: 'visit', port: move.visit, visits: c.visits.includes(move.visit) ? c.visits : [...c.visits, move.visit] };
  }
  if (c.sent || c.page !== 'pack') return c;
  if (move === 'count') return { ...c, count: !c.count };
  const { aboard } = cargoPlan(d, c);
  if (move === 'send') return aboard === 0 ? { ...c, sent: true, page: 'map' } : c;
  if (typeof move === 'object' && 'bin' in move) {
    const delta = move.change === 'rest' ? aboard : move.change;
    if (!delta || delta > aboard || c.loads[move.bin] + delta < 0) return c;
    const loads: Pair = [...c.loads];
    loads[move.bin] += delta;
    return { ...c, loads };
  }
  return c;
}
