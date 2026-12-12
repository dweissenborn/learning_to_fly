// A passage: prose with sentence and word highlighting, or a functional text drawn like the real thing.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Passage as P, Sign } from '@wayfinder/schema';
import { useReading } from './media';
import { passageText } from './content';
import { log } from './db';
import { Btn, SpeakBtn } from './ui';
import { LessonPicture } from './LessonPicture';
import { withNames } from './whoswho';

export type Mark = 'hl' | 'picked' | 'tried' | 'right' | 'hinted';
export interface PassageProps {
  passage: P;
  /** Marks per sentence (prose) or per row (visual). */
  marks?: Record<number, Mark>;
  /** Marks per word (lower case). */
  wordMarks?: Record<string, Mark>;
  /** Make sentences, rows or words tappable. */
  tap?: { unit: 'sentence' | 'word' | 'row'; onTap: (index: number, word?: string) => void };
  focus?: string;
  pictures?: boolean;
  listenOnly?: boolean;
  credit?: boolean;
  speakKey?: string;
  /** LTF-03: show who's who dots, except under `skip` (the pronoun the question asks about). */
  refs?: { skip?: string };
  /** LTF-03: show and read names in place of the pronouns the passage's refs know. */
  names?: boolean;
}

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9'-]/g, '').replace(/'s$/, '');

export function Passage({ passage: p, marks = {}, wordMarks = {}, tap, focus, pictures = true, listenOnly, credit = true, speakKey, refs, names }: PassageProps) {
  const reading = useReading();
  const readingHere = reading.key === (speakKey ?? p.id);
  // LTF-03: with names on, the passage is shown and read with names in place of pronouns, and has no dots to tap.
  const sentences = names && p.refs?.length ? p.sentences.map((s, i) => withNames(s, i, p.refs!)) : p.sentences;
  if (sentences !== p.sentences) refs = undefined;
  // LTF-04: word help. Each glossed word is underlined where it first appears.
  const glosses = !tap && !listenOnly ? p.words ?? [] : [];
  const [open, setOpen] = useState<number | null>(null);
  const [who, setWho] = useState<{ w: string; to: string } | null>(null);
  // Never inside a tappable sentence or row, which would put a button inside a button.
  const refOf = (s: number, w: string, n: number) => (refs && !listenOnly && (!tap || tap.unit === 'word') && w !== refs.skip?.toLowerCase()
    ? p.refs?.find((r) => r.s === s && r.w.toLowerCase() === w && (r.n ?? 1) === n) : undefined);
  const shownGloss = new Set<number>();
  const openGloss = (g: number) => {
    setOpen(g);
    void log({ type: 'activity', session: 'reading', kind: 'word-help', word: glosses[g].word, item: p.id });
  };
  const visual = !!p.visual;
  const cls = (m?: Mark) => (m === 'hinted' ? 'hl' : m ?? '');
  return <article className={`passage ${tap ? 'tappable' : ''} ${listenOnly ? 'listen-only' : ''}`} aria-label={p.title}>
    <div className="passage-head">
      {pictures && p.picture && <span className="passage-symbol" aria-hidden><LessonPicture label={p.title} emoji={p.picture} /></span>}
      <h3>{listenOnly ? 'Listen' : p.title}</h3>
      <SpeakBtn lines={passageText({ ...p, sentences })} k={speakKey ?? p.id} label={listenOnly ? 'Hear it again' : 'Read to me'} className="small" />
    </div>
    {p.sentences.length > 0 && <div aria-hidden={listenOnly || undefined}>{paragraphs(p).map(([from, to]) => <p key={from} className="prose">
      {sentences.slice(from, to).map((s, k) => {
        const i = from + k;
        const m = visual ? undefined : marks[i];
        const live = readingHere && reading.line === i;
        const words = tokens(s);
        const seenWord = new Map<string, number>();
        const body = words.map((w, k) => {
          if (/^\s+$/.test(w.text)) return w.text;
          const n = norm(w.text);
          const wm = wordMarks[n];
          const reads = live && reading.char >= w.start && reading.char < w.start + Math.max(w.text.length, reading.len);
          const c = `word ${focus && n === norm(focus) ? 'cue' : ''} ${reads ? 'reading' : ''} ${cls(wm)}`;
          const lw = w.text.toLowerCase().replace(/[^a-z'-]/g, '');
          seenWord.set(lw, (seenWord.get(lw) ?? 0) + 1);
          const ref = refOf(i, lw, seenWord.get(lw)!);
          if (ref) return <span key={k} className={`${c} ref ${who?.to === ref.to && who.w === w.text ? 'on' : ''}`} {...pressable(() => {
            setWho({ w: w.text, to: ref.to });
            void log({ type: 'activity', session: 'reading', kind: 'who-help', word: w.text, item: p.id });
          })}>{w.text}</span>;
          const g = glosses.findIndex((x, gi) => !shownGloss.has(gi) && x.word.toLowerCase() === w.text.toLowerCase().replace(/[^a-z'-]/g, ''));
          if (g >= 0) {
            shownGloss.add(g);
            return <span key={k} className={`${c} gloss ${open === g ? 'on' : ''}`} aria-expanded={open === g} {...pressable(() => openGloss(g))}>{w.text}</span>;
          }
          return tap?.unit === 'word'
            ? <span key={k} className={c} {...pressable(() => tap.onTap(i, n))}>{w.text}</span>
            : <span key={k} className={c}>{w.text}</span>;
        });
        const c = `sentence ${cls(m)} ${live ? 'reading' : ''}`;
        return <span key={i}><span className={c} {...(tap?.unit === 'sentence' ? pressable(() => tap.onTap(i)) : {})}>{body}</span>{' '}</span>;
      })}
    </p>)}</div>}
    {who && <div className="gloss-card appear" aria-live="polite">
      <span className="gloss-pic" aria-hidden>👉</span>
      <div style={{ flex: 1 }}><b>{who.w}</b> = <b>{who.to}</b></div>
      <SpeakBtn lines={[`${who.w} means ${who.to}`]} k={`ref-${p.id}`} label="" className="small iconbtn" />
      <Btn className="small quiet" onPress={() => setWho(null)}>Got it</Btn>
    </div>}
    {open !== null && glosses[open] && <div className="gloss-card appear" aria-live="polite">
      <span className="gloss-pic" aria-hidden>{glosses[open].pic}</span>
      <div style={{ flex: 1 }}><b>{glosses[open].word}</b>: {glosses[open].means}</div>
      <SpeakBtn lines={[`${glosses[open].word}: ${glosses[open].means}`]} k={`gloss-${p.id}-${open}`} label="" className="small iconbtn" />
      <Btn className="small quiet" onPress={() => setOpen(null)}>Got it</Btn>
    </div>}
    {p.visual && <div style={{ marginTop: p.sentences.length ? '1rem' : 0 }}><Visual p={p} marks={marks} onRow={tap?.unit === 'row' ? (i) => tap.onTap(i) : undefined} /></div>}
    {credit && <div className="credit">{creditLine(p)}</div>}
  </article>;
}

/** Sentence ranges for each paragraph; `breaks` lists the sentences that start a new one. */
const paragraphs = (p: P): [number, number][] => {
  const starts = [0, ...(p.breaks ?? []).filter((b) => b > 0 && b < p.sentences.length)];
  return starts.map((s, k) => [s, starts[k + 1] ?? p.sentences.length]);
};

/** Inline text that acts as a button but still wraps like text, so the layout does not jump between modes. */
const pressable = (on: () => void) => ({
  role: 'button', tabIndex: 0, onClick: on,
  onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on(); } },
});

function tokens(s: string) {
  const out: { text: string; start: number }[] = [];
  const re = /\s+|[^\s]+/g;
  let m;
  while ((m = re.exec(s))) out.push({ text: m[0], start: m.index });
  return out;
}

export function creditLine(p: P) {
  const c = p.credit;
  const lic = { original: 'Written for Learning to Fly, shared under CC BY-SA 4.0', 'public-domain': 'Public domain', CC0: 'CC0', 'CC-BY-4.0': 'CC BY 4.0', 'CC-BY-SA-4.0': 'CC BY-SA 4.0' }[c.licence];
  return `“${c.title}”. ${c.author}. ${c.licence === 'original' ? '' : c.source + '. '}${lic}${c.adapted ? '. Adapted' : ''}.`;
}

// ---------------------------------------------------------------- visuals
function ReadingTable({ children }: { children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(false);
  const [right, setRight] = useState(false);
  function measure() {
    const el = area.current!;
    setLeft(el.scrollLeft > 1);
    setRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }
  useLayoutEffect(() => {
    const el = area.current!;
    const size = new ResizeObserver(measure);
    size.observe(el);
    size.observe(el.querySelector('table')!);
    return () => size.disconnect();
  }, []);
  const slide = (direction: number) => {
    const el = area.current!;
    // Start with the first cut-off column. Fixed page lengths can skip a
    // station entirely at large print sizes. Pan within an oversized column.
    const view = el.getBoundingClientRect();
    const columns = Array.from(el.querySelectorAll('th'), th => th.getBoundingClientRect());
    const next = direction > 0 ? columns.find(c => c.right > view.right + 1)
      : columns.reverse().find(c => c.left < view.left - 1);
    const step = next && (direction > 0 ? next.left - view.left : view.right - next.right);
    el.scrollBy(direction * (step && step > 1 ? step : el.clientWidth * .75), 0);
  };
  return <>
    {(left || right) && <div className="column-controls">
      <Btn className="small" isDisabled={!left} aria-label="Show columns to the left" onPress={() => slide(-1)}>←</Btn>
      <span>More columns</span>
      <Btn className="small" isDisabled={!right} aria-label="Show columns to the right" onPress={() => slide(1)}>→</Btn>
    </div>}
    <div ref={area} className="table-wrap" tabIndex={0} onScroll={measure}>{children}</div>
  </>;
}

function Visual({ p, marks, onRow }: { p: P; marks: Record<number, Mark>; onRow?: (i: number) => void }) {
  const v = p.visual!;
  const rc = (i: number) => `vrow ${marks[i] === 'hinted' ? 'hl' : marks[i] ?? ''}`;
  const rowProps = (i: number) => onRow ? { onClick: () => onRow(i), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRow(i); } }, tabIndex: 0, role: 'button' } : {};
  switch (v.type) {
    case 'signs':
      return <div className="v-signs">{v.signs.map((s, i) => <div key={i} className={`v-sign ${rc(i)}`} {...rowProps(i)} aria-label={onRow ? s.text : undefined}><SignFace s={s} /></div>)}</div>;
    case 'table':
      return <>{v.title && <h4 className="table-title">{v.title}</h4>}
      <ReadingTable><table className="v-table" aria-label={v.title}>
        <thead><tr>{v.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{v.rows.map((r, i) => <tr key={i} className={rc(i)} {...rowProps(i)}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
      </table></ReadingTable>{v.note && <div className="v-note">{v.note}</div>}</>;
    case 'list': {
      const L = v.ordered ? 'ol' : 'ul';
      return <div>{v.title && <h4 style={{ margin: '0 0 0.4rem' }}>{v.title}</h4>}<L className="v-list">{v.rows.map((r, i) => <li key={i} className={rc(i)} {...rowProps(i)}>{r}</li>)}</L>{v.note && <div className="v-note">{v.note}</div>}</div>;
    }
    case 'label':
      return <div className="v-label"><h4>{v.title}</h4>{v.rows.map((r, i) => <div key={i} className={`lrow ${rc(i)}`} {...rowProps(i)}><b>{r.k}</b><span>{r.v}</span></div>)}{v.warning && <div className="warn">⚠️ {v.warning}</div>}</div>;
    case 'message':
      return <div className={`v-msg ${v.app}`}>
        <div className="from">{v.app === 'email' ? '✉️' : v.app === 'note' ? '📝' : '💬'} {v.from}{v.to ? ` to ${v.to}` : ''}{v.time ? ` · ${v.time}` : ''}</div>
        {v.subject && <div className="subject">{v.subject}</div>}
        {v.rows.map((r, i) => <div key={i} className={`mrow ${rc(i)}`} {...rowProps(i)}>{r}</div>)}
      </div>;
    case 'prompt':
      return <div className="v-prompt" role="group" aria-label="A message on a screen">
        {v.icon && <div className="picon" aria-hidden>{v.icon}</div>}
        <h4>{v.title}</h4>
        {v.rows.map((r, i) => <p key={i} className={rc(i)} {...rowProps(i)}>{r}</p>)}
        <div className="pbtns">{v.buttons.map((b, k) => <span key={k} className={`pbtn ${rc(v.rows.length + k)}`} {...rowProps(v.rows.length + k)}>{b}</span>)}</div>
      </div>;
    case 'form':
      return <div className="v-form"><h4>{v.title}</h4>{v.rows.map((r, i) => <div key={i} className={`frow ${rc(i)}`} {...rowProps(i)}><span>{r.k}</span><span className="fbox">{r.v}</span></div>)}</div>;
    case 'notice':
      return <div className="v-notice">{v.icon && <div style={{ textAlign: 'center', fontSize: '2rem' }} aria-hidden>{v.icon}</div>}<h4>{v.title}</h4>{v.rows.map((r, i) => <p key={i} className={rc(i)} {...rowProps(i)}>{r}</p>)}</div>;
  }
}

const SIGN_FILL = { red: '#c8322f', yellow: '#f4c430', green: '#1f7a4a', blue: '#1f5fa8', white: '#fafafa', orange: '#f28c28', brown: '#7a4a2a', black: '#222' };
export function SignFace({ s }: { s: Sign }) {
  const fill = SIGN_FILL[s.color];
  const ink = ['yellow', 'white', 'orange'].includes(s.color) ? '#111' : '#fff';
  const style = { backgroundColor: fill, color: ink };
  const label = `Sign: ${s.text}`;
  // The sign is the text he has to read. Let it wrap at his chosen size,
  // including the last line of a timetable or a long safety instruction.
  if (s.shape === 'rect' || s.shape === 'square') return <span role="img" aria-label={label} className="sign-face sign-board" style={style}>
    {s.icon && <span aria-hidden>{s.icon}</span>}
    <span>{s.text}</span>
  </span>;
  const shape = {
    octagon: <polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" />,
    triangle: <polygon points="50,6 96,90 4,90" />,
    diamond: <polygon points="50,3 97,50 50,97 3,50" />,
    circle: <circle cx="50" cy="50" r="46" />,
  }[s.shape];
  return <span role="img" aria-label={label} className="sign-face sign-symbol">
    <svg viewBox="0 0 100 100" aria-hidden fill={fill} stroke={ink} strokeWidth="4" strokeLinejoin="round">
      {shape}
      <text x="50" y={s.shape === 'triangle' ? 77 : 64} textAnchor="middle" fontSize="38" fill={ink} stroke="none">{s.icon ?? '!'}</text>
    </svg>
    <span>{s.text}</span>
  </span>;
}
