import data from './adventures.json';
import { PORTS } from './letters';

export type AdventureId = 'tune' | 'lantern' | 'museum';
export type Pick = 0 | 1;
interface Stop { port: string; title: string; opening: string; ask: string }
interface Choice { label: string; result: string }
export interface Adventure {
  id: AdventureId; title: string; cover: string; blurb: string;
  find: Stop & { notice: string[]; question: string; feedback: string[]; choices: (Choice & { item: string })[] };
  make: Stop & { plans: { label: string; size: number; made: string }[]; instruction: string; example: string };
  share: Stop & { choices: Choice[]; visitors: string[] };
}
export const ADVENTURES = data as Adventure[];
export const portName = (id: string) => PORTS.find(p => p.id === id)!.name;
export const withItem = (text: string, item: string) => text.replaceAll('{item}', item);

export interface Edition { find: Pick; plan: Pick; amount: number; ending: Pick }
export interface Draft {
  step: 0 | 1 | 2; find: Pick | null; plan: Pick; amount: number; ending: Pick | null;
  clue: boolean; line: number | null; help: boolean;
}
export const newDraft = (): Draft => ({ step: 0, find: null, plan: 0, amount: 2, ending: null, clue: false, line: null, help: false });
export const editionKey = (e: Edition) => [e.find, e.plan, e.amount, e.ending].join('-');
export const countWords = (n: number, word: string) => n + ' ' + word + (n === 1 ? '' : 's');
export function bookLabel(a: Adventure, e: Edition) {
  return [a.find.choices[e.find].label, buildModel(a.id, a.make.plans[e.plan].size, e.amount).line, a.share.choices[e.ending].label].join(' · ');
}

/** The diagram, counting help, read-aloud and finished book all use the same quantities. */
export function buildModel(id: AdventureId, size: number, amount: number) {
  if (id === 'museum') {
    const left = size - amount;
    return { min: 0, max: size, control: 'Prints for visitors', groups: [Array.from({ length: size }, (_, i) => i >= amount)],
      line: 'The visitors get ' + countWords(amount, 'print') + '. The case keeps ' + countWords(left, 'print') + '.',
      count: size + ' prints to start. ' + size + ' − ' + amount + ' = ' + left + '.',
      key: 'A filled pocket holds a print. An empty pocket marks one given away.' };
  }
  const half = id === 'lantern', total = size * amount, perGroup = half ? size / 2 : size;
  const groups = Array.from({ length: amount }, () => Array.from({ length: size }, (_, i) => !half || i % 2 === 0));
  const counted = groups.map((_, i) => (i + 1) * perGroup).join(', ');
  return { min: 1, max: 4, control: half ? 'Strips in the lantern' : 'Tickets in the tune', groups,
    line: half ? countWords(amount, 'strip') + (amount === 1 ? ' has ' : ' have ') + countWords(total, 'pane') + '. Half will glow. That makes ' + countWords(total / 2, 'lit pane') + '.'
      : countWords(amount, 'ticket') + (amount === 1 ? ' holds ' : ' hold ') + countWords(total, 'tap') + '.',
    count: (half ? 'Count the open panes. ' : 'Count the taps. ') + counted + '. ' + amount + ' × ' + perGroup + ' = ' + (amount * perGroup) + '.',
    key: half ? 'A cutout lets light through. A covered pane stays dark.' : 'Each dot is one tap. Leave a rest between tickets.' };
}
