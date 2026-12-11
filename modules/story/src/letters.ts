import data from './letters.json';

export interface Branch {
  label: string; note: string; meaning: string; problem: string;
  numbers: [number, number]; ending: string; memory: string;
}
export interface Letter {
  id: string; title: string; opening: string; choice: string;
  operation: 'half' | 'times' | 'add' | 'subtract'; branches: [Branch, Branch];
}
export interface Port { id: string; name: string; sender: string; invite: string; stamp: string; reply: string; letters: [Letter, Letter] }
export const PORTS = data as Port[];
export type Postmarks = Record<string, 0 | 1>;

export function sumFor(op: Letter['operation'], [a, b]: Branch['numbers']) {
  switch (op) {
    case 'half': return { answer: a / 2, clue: `Make two equal groups of ${a / 2}. Together they make ${a}.`, model: 'Watch. Half of 4 is 2. Two rows for me and two for you.' };
    case 'times': return { answer: a * b, clue: `Count ${a} groups of ${b}. ${Array.from({ length: a }, (_, i) => (i + 1) * b).join(', ')}.`, model: 'Watch. Three pairs of socks make six socks. Count by twos with me. 2, 4, 6.' };
    case 'add': return { answer: a + b, clue: `Start at ${a}. Count on ${b}. ${Array.from({ length: b }, (_, i) => a + i + 1).join(', ')}.`, model: 'Watch. Two letters arrive, then one more. Now there are three.' };
    case 'subtract': return { answer: a - b, clue: `Start with ${a}. Take away ${b}, one at a time. ${Array.from({ length: b }, (_, i) => a - i - 1).join(', ')}.`, model: 'Watch. Four cards are on the table. I put one away. Three are left.' };
  }
}

export interface Delivery { origin: string; letter: string; branch: 0 | 1; from: string; to: string; packs: number; copies: number }
