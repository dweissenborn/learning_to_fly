// The reviewed content bank, bundled at build time. Nothing a child reads comes from anywhere else.
import type { Item, Passage, SkillBank, SkillId, Strand } from '@wayfinder/schema';
import { buildPool } from '@wayfinder/engine';
import meta from '../../../content/skills.json';
import placementData from '../../../content/placement.json';
import todayData from '../../../content/today.json';

const banks = Object.values(import.meta.glob<SkillBank>('../../../content/bank/*.json', { eager: true, import: 'default' }));
export const pool = buildPool(banks);
export const bankCount = banks.length;

export interface SkillMeta { name: string; ican: string; praise: string[]; talk: string; offline: string; realworld: string }
export const SKILL = meta.skills as Record<SkillId, SkillMeta>;
export const STRAND = meta.strands as Record<Strand, { region: string; short: string; intro: string; icon: string }>;

export const placement = placementData as {
  words: { word: string; options: string[]; answer: number }[];
  reading: { passage: Passage; items: Item[] };
  listening: { passage: Passage; items: Item[] };
  /** LTF-13: sets of six "Who did it?" sentences, answered by tapping a picture. */
  grammar: GrammarItem[][];
};
export interface GrammarItem { form: string; sentence: string; ask: string; options: { emoji: string; label: string }[]; answer: number }
for (const part of [placement.reading, placement.listening]) pool.passages.set(part.passage.id, part.passage);

export interface Lesson { id: string; name: string; emoji: string; what: string[]; ask: string[] }
export const today = todayData as {
  lessons: Lesson[]; weekend: Lesson[]; game: Lesson & { after: string[] }; defaultTimetable: string[]; who: string[];
  feelings: { word: string; emoji: string }[]; why: string[]; hard: string[];
  show: { kinds: { text: string; emoji: string }[]; mostlyAbout: string[]; problem: string[]; events: string[]; ending: string[]; ask: string[] };
  /** "What happened after that?" (LTF-05): after something hard, and after what he did. */
  after: { hard: string[]; done: string[] };
};

export const TOPICS: { id: SkillBank['passages'][number]['topics'][number]; label: string; emoji: string }[] = [
  { id: 'space', label: 'Space', emoji: '🚀' },
  { id: 'animals', label: 'Animals', emoji: '🐾' },
  { id: 'transport', label: 'Trains and transport', emoji: '🚆' },
  { id: 'weather', label: 'Weather', emoji: '⛈️' },
  { id: 'maps', label: 'Maps and places', emoji: '🗺️' },
  { id: 'mining', label: 'Mining and building', emoji: '⛏️' },
  { id: 'games', label: 'Games and tech', emoji: '🎮' },
  { id: 'sports', label: 'Sports', emoji: '⚽' },
  { id: 'food', label: 'Food and cooking', emoji: '🍳' },
  { id: 'dinosaurs', label: 'Dinosaurs', emoji: '🦕' },
  { id: 'robots', label: 'Robots and machines', emoji: '🤖' },
  { id: 'ocean', label: 'Ocean', emoji: '🌊' },
  { id: 'music', label: 'Music', emoji: '🎵' },
  { id: 'nature', label: 'Nature', emoji: '🌲' },
];

/** Praise that names the skill (R9). Uses the item's cue word where the template asks for it. */
export function praiseFor(item: Item, n: number) {
  const list = SKILL[item.skill]?.praise ?? ['You did it.'];
  return list[n % list.length].replace('{focus}', item.focus ?? 'the word');
}

/** Only rearrange a matching set of signs. A station board with extra
 * instructions stays in its original order. Keep source row numbers for
 * hints, including saved flights made before the doors were aligned. */
export function itemPassage(item: Item): { passage: Passage; sourceRows?: number[] } {
  const passage = pool.passages.get(item.passage)!;
  const v = passage.visual;
  if (item.format !== 'scene' || v?.type !== 'signs' || item.objects?.length !== v.signs.length) return { passage };
  const sourceRows = item.objects.map(o => v.signs.findIndex(s => s.text === o.sign?.text));
  if (sourceRows.includes(-1) || new Set(sourceRows).size !== sourceRows.length) return { passage };
  return { passage: { ...passage, visual: { ...v, signs: sourceRows.map(i => v.signs[i]) } }, sourceRows };
}

/** Plain text of a passage for read-aloud. */
export function passageText(p: Passage): string[] {
  const v = p.visual;
  const out = [...p.sentences];
  if (!v) return out;
  if (v.type === 'signs') out.push(...v.signs.map((s) => `The sign says: ${s.text}.`));
  else if (v.type === 'table') {
    if (v.title) out.push(v.title + '.');
    out.push(...v.rows.map((r) => r.map((c, i) => `${v.columns[i] ?? ''} ${c}`).join(', ') + '.'));
    if (v.note) out.push(v.note);
  } else if (v.type === 'label' || v.type === 'form') {
    out.push(v.title + '.', ...v.rows.map((r) => `${r.k}: ${'v' in r && r.v ? r.v : 'blank'}.`));
    if (v.type === 'label' && v.warning) out.push(v.warning);
  } else if (v.type === 'message') {
    out.push(`A message from ${v.from}.`, ...(v.subject ? [v.subject + '.'] : []), ...v.rows);
  } else if (v.type === 'prompt') out.push(v.title + '.', ...v.rows, `The buttons say: ${v.buttons.join(', ')}.`);
  else {
    if ('title' in v && v.title) out.push(v.title + '.');
    out.push(...v.rows);
  }
  return out;
}
