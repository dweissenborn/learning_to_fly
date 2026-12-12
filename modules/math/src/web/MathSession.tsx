// LTF-41: math on the core session loop. A check-in (the scouting framing: no timer, no score, two misses in a row end
// it kindly and it picks up next time), then lessons on the next skill: a re-check if a skill stalled, a warm-up review,
// a worked example, a few together, then his turn. A miss opens the named next step for one more try; a second miss
// shows the answer (LTF-38). Sessions finish like reading's: the journey moves and he adds to his island.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { ALL_SKILLS, mulberry32, pointsFor, RULES, type Progress } from '@wayfinder/engine';
import type { AnswerEvent, LogEvent } from '@wayfinder/schema';
import { useFlightLeg, Bookmark, useTimeOnQuestion, useBookmarkRef, useBookmarkState, useForgetBookmark, Btn, Finish, finishedCount, Guide, log, sfx, SpeakBtn, stopSpeaking, type Settings } from '@wayfinder/web/host';
import { choicesFor, judge, makeProblem, mathMinMs, SETTINGS, STORY_SKILLS, storyFor, type Entry, type MathProblem, type Setting } from '../engine/math';
import { checkinNext, deriveMath } from '../engine/mathPath';
import type { MathSettings } from '../settings';
import { FractionBar, Keypad, keypadEntry, MATH_HINT, MATH_NAME, TimesTable } from './MathView';

type Phase = 'placement' | 'recheck' | 'warmup' | 'together' | 'yourturn';
const TOGETHER = 3, YOURTURN = 5;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const f = ([n, d]: [number, number]) => (d === 1 ? `${n}` : `${n}/${d}`);

/** A worked example, step by step, in the words a teacher would say. Dividing follows keep, change, flip. */
export function workedSteps(p: MathProblem): string[] {
  const [a, b] = [p.a, p.b];
  switch (p.op) {
    case 'shade': return [`Count all the equal parts: ${a[1]}. That is the bottom number.`, `Count the shaded parts: ${a[0]}. That is the top number.`, `So ${a[0]}/${a[1]} of the bar is shaded.`];
    case 'fact': return [`${a[0]} × ${b[0]} means ${a[0]} groups of ${b[0]}.`, `Count by ${b[0]}s, or find it with the Times table button.`, `${a[0]} × ${b[0]} = ${a[0] * b[0]}.`];
    case 'quot': return [`${a[0]} ÷ ${b[0]} asks: how many groups of ${b[0]} make ${a[0]}?`, `${b[0]} × ${a[0] / b[0]} = ${a[0]}.`, `So ${a[0]} ÷ ${b[0]} = ${a[0] / b[0]}.`];
    case 'gcf': { const g = gcd(a[0], b[0]); return [`A common factor divides both ${a[0]} and ${b[0]}.`, `Try the biggest first: ${g} goes into ${a[0]} (${a[0] / g} times) and into ${b[0]} (${b[0] / g} times).`, `No bigger number divides both, so the greatest common factor is ${g}.`]; }
    case 'divrem': { const q = Math.floor(a[0] / b[0]), r = a[0] % b[0]; return [`How many ${b[0]}s fit in ${a[0]}? ${b[0]} × ${q} = ${b[0] * q}, and one more would be too many.`, `What is left over? ${a[0]} − ${b[0] * q} = ${r}.`, `So ${a[0]} ÷ ${b[0]} = ${q} r ${r}.`]; }
    case 'equiv': { const k = b[0] / a[1]; return [`The bottom ${a[1]} became ${b[0]}: it was multiplied by ${k}.`, `Multiply the top by ${k} too: ${a[0]} × ${k} = ${a[0] * k}.`, `So ${f(a)} = ${a[0] * k}/${b[0]}.`]; }
    case 'simplify': { const g = gcd(a[0], a[1]); return [`Find the biggest number that divides ${a[0]} and ${a[1]}: ${g}.`, `${a[0]} ÷ ${g} = ${a[0] / g}, and ${a[1]} ÷ ${g} = ${a[1] / g}.`, `So ${f(a)} = ${a[0] / g}/${a[1] / g}.`]; }
    case 'tomixed': { const w = Math.floor(a[0] / a[1]), r = a[0] % a[1]; return [`How many ${a[1]}s fit in ${a[0]}? ${w}. That is the whole number.`, `Left over: ${a[0]} − ${w * a[1]} = ${r}. That is the top.`, `The bottom stays ${a[1]}: ${w} ${r}/${a[1]}.`]; }
    case 'toimproper': { const w = Math.floor(a[0] / a[1]), r = a[0] % a[1]; return [`Multiply the whole number by the bottom: ${w} × ${a[1]} = ${w * a[1]}.`, `Add the top: ${w * a[1]} + ${r} = ${a[0]}.`, `Keep the bottom: ${a[0]}/${a[1]}.`]; }
    case 'mul': return [`Multiply the tops: ${a[0]} × ${b[0]} = ${a[0] * b[0]}.`, `Multiply the bottoms: ${a[1]} × ${b[1]} = ${a[1] * b[1]}.`, `So ${f(a)} × ${f(b)} = ${a[0] * b[0]}/${a[1] * b[1]}. Simplify it if you can.`];
    case 'div': return [`Keep the first fraction: ${f(a)}.`, `Change ÷ to ×.`, `Flip the second fraction: ${f(b)} becomes ${b[1]}/${b[0]}.`,
      `Multiply: ${a[0]} × ${b[1]} = ${a[0] * b[1]}, and ${a[1]} × ${b[0]} = ${a[1] * b[0]}.`, `So ${f(a)} ÷ ${f(b)} = ${a[0] * b[1]}/${a[1] * b[0]}. Simplify it if you can.`];
  }
}

/** Every math screen has the same top bar, so the page lays out as reading's does. */
const Top = ({ label }: { label?: string }) => <header className="topbar strand-math"><h1 style={{ margin: 0, fontSize: '1.4rem' }}>🧮 Math</h1><span className="spacer" />{label && <span className="muted">{label}</span>}</header>;

/** What one problem's answer was: right first time with no help, helped (the Help step he reached, or 1 for the clue
 * after a miss), shown after two misses, from the choices or the keypad, and a guess faster than reading (LTF-43). */
type Answered = { correct: boolean; shown: boolean; tries: number; ms: number; hint: number; format: 'keypad' | 'choices'; rapid: boolean; view?: 'story' | 'plain' };
const HELP_STEP = ['', 'Step 1 of 3: three choices. Pick one, or type your answer.', 'Step 2 of 3: a smaller step.', 'Step 3 of 3: here is how. Now you try it.'];
const HELP_NEXT = ['', 'Help: show three choices', 'Help: a smaller step', 'Help: show me how'];

/** One problem. On the keypad, or from three choices while a skill is new (LTF-43). One Help button with three steps:
 * three choices, a smaller step, the worked answer; an answer after any step counts as helped. A miss opens the named
 * next step for one more try; a second miss shows the answer (LTF-38). */
function MathItem({ p, phase, guide, ramp = false, guessCheck = false, story, plain = false, rng, onDone }: { plain?: boolean; p: MathProblem; phase: Phase; guide: Settings['guide']; ramp?: boolean; guessCheck?: boolean; story?: { lines: string[]; emoji: string }; rng: () => number; onDone: (r: Answered) => void }) {
  const [view, setView] = useBookmarkState<'story' | 'plain'>('view', !plain && story ? 'story' : 'plain'); // LTF-42: switching never counts as help
  const [v, setV] = useBookmarkState<Entry>('v', {});
  const [tries, setTries] = useBookmarkState('tries', 0);
  const [state, setState] = useBookmarkState<null | 'right' | 'helped' | 'shown' | 'answered' | 'clue' | 'fill'>('state', null);
  const [error, setError] = useBookmarkState<string>('error');
  const [help, setHelp] = useBookmarkState('help', 0);
  const timeOnQuestion = useTimeOnQuestion(), first = useBookmarkRef<number | undefined>('first', undefined), viaChoice = useBookmarkRef('viaChoice', false);
  const [options] = useBookmarkState('options', () => choicesFor(p, rng));
  const quiet = phase === 'placement' || phase === 'recheck'; // a check: no right or wrong shown, no second try, no help
  const showChoices = !quiet && (ramp || help >= 1);
  const done = state === 'right' || state === 'helped' || state === 'shown' || state === 'answered';
  const feedback = useRef<HTMLDivElement>(null), hint = useRef<HTMLDivElement>(null);
  // Next may be a screen below the question on a phone or with large text.
  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);
  useEffect(() => {
    if (state) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [state]);
  useEffect(() => {
    // The full example can be taller than the viewport. Always start at step one.
    if (help) hint.current?.scrollIntoView({ block: help === 3 ? 'start' : 'nearest' });
  }, [help]);
  const spoken = p.op === 'equiv'
    ? p.a[0] + ' over ' + p.a[1] + ' equals what number over ' + p.b[0] + '? Find the top number.'
    : p.prompt.replace('÷', ' divided by ').replace('×', ' times ').replaceAll('/', ' over ');
  const submit = (e: Entry, chosen: boolean) => {
    if (done) return;
    const r = judge(p, e);
    if (r.incomplete) { setState('fill'); return; }
    first.current ??= timeOnQuestion();
    viaChoice.current = chosen;
    const t = tries + 1;
    setTries(t);
    if (quiet) { setState('answered'); setError(r.right ? 'right' : 'miss'); return; }
    if (r.right) { if (t === 1 && !help) { setState('right'); sfx.good(); } else setState('helped'); return; }
    if (t === 1) { setState('clue'); setError(r.error ? MATH_HINT[r.error] : 'Not this time. Check each step again.'); return; }
    setV(p.answer!); setState('shown');
  };
  // In choices mode the choices are already showing, so Help starts at the smaller step.
  const more = () => setHelp((h) => (ramp && !h ? 2 : Math.min(3, h + 1)));
  const next = () => onDone({
    correct: tries === 1 && (quiet ? error === 'right' : state === 'right'), shown: state === 'shown', tries: Math.max(1, tries), ms: timeOnQuestion(),
    // The session's mode, not how he tapped: a choice after Help in a typed session is a helped typed answer, a miss toward mastery.
    hint: Math.max(help, tries > 1 ? 1 : 0), format: ramp ? 'choices' : 'keypad',
    rapid: guessCheck && !quiet && (first.current ?? Infinity) < mathMinMs(p, viaChoice.current), ...(story ? { view } : {}),
  });
  const shownStory = view === 'story' ? story : undefined;
  return <div className="stack math-item">
    <div className="stack math-question">
      <div className={shownStory ? 'card math-story' : undefined}>
        <div className="row math-story-head">
          {shownStory ? <span className="math-story-pic" aria-hidden>{shownStory.emoji}</span>
            : <p className="math-prompt" style={{ flex: story ? '1 1 auto' : 1 }}>{p.prompt}</p>}
          {story && !done && <Btn className="small" aria-pressed={!shownStory} onPress={() => setView(shownStory ? 'plain' : 'story')}>
            {shownStory ? 'Show the numbers' : 'Show the story'}
          </Btn>}
          <SpeakBtn lines={shownStory ? shownStory.lines : [spoken]} k={(shownStory ? 'ms-' : 'm-') + p.prompt} label="" className="small iconbtn" />
        </div>
        {shownStory?.lines.map(l => <p key={l} style={{ margin: 0 }}>{l}</p>)}
      </div>
      {p.bar && <FractionBar {...p.bar} />}
      {showChoices && <div className="tiles math-choices" role="group" aria-label="Choices">{options.map((o) =>
        <Btn key={o.text} className={`big ${state === 'shown' && o.right ? 'on' : ''}`} isDisabled={done} onPress={() => submit(o.entry, true)}>{o.text}</Btn>)}</div>}
      {help > 0 && !done && <div ref={hint} className="feedback hint appear" aria-live="polite"><Guide id={guide} mood="think" size={44} /><div className="stack" style={{ gap: '0.4rem' }}>
        <span><b>{HELP_STEP[help]}</b>{help === 2 && ` ${workedSteps(p)[0]}`}</span>
        {help === 3 && <ol className="math-steps">{workedSteps(p).map((x) => <li key={x}>{x}</li>)}</ol>}
      </div></div>}
    </div>
    {(quiet || !ramp) && <Keypad key={p.prompt + (state === 'shown' ? '-shown' : '')} shape={p.shape}
      givenBottom={p.op === 'equiv' ? p.b[0] : undefined} wholeOptional={p.form !== 'mixed'} locked={done}
      value={done && viaChoice.current ? p.answer! : v} onChange={(x) => { if (!done) { setV(x); if (state === 'fill') setState(null); } }}
      onCheck={() => submit(keypadEntry(p, v), false)} />}
    <div className="stack math-response" ref={feedback}>
      <div aria-live="polite" className="stack">
        {state === 'fill' && <div className="feedback neutral appear"><Guide id={guide} size={44} /><span>{p.op === 'equiv' ? 'Fill in the top number.' : 'Fill in every box first.'}</span></div>}
        {state === 'clue' && <div className="feedback hint appear"><Guide id={guide} mood="think" size={44} /><span>{error} Try once more.</span></div>}
        {state === 'right' && <div className="feedback good appear"><Guide id={guide} mood="happy" size={44} /><span><b>Right.</b></span></div>}
        {state === 'helped' && <div className="feedback neutral appear"><Guide id={guide} size={44} /><span>{help ? 'You found it with help.' : 'You found it with the clue.'}</span></div>}
        {state === 'shown' && <div className="feedback neutral appear"><Guide id={guide} mood="think" size={44} /><span>Here is the answer. <b>Now you have seen how.</b></span></div>}
        {state === 'answered' && <div className="feedback neutral appear"><Guide id={guide} size={44} /><span>Got it. On to the next one.</span></div>}
      </div>
      {!quiet && !done && <div className="row">
        {help < 3 && <Btn className="small" onPress={more}><span aria-hidden>💡</span> {HELP_NEXT[ramp && !help ? 2 : help + 1]}</Btn>}
        <TimesTable />
      </div>}
      {done && <Btn className="primary big appear" autoFocus onPress={next}>Next <span aria-hidden>→</span></Btn>}
    </div>
  </div>;
}

const placementAnswers = (events: readonly LogEvent[]) => events.filter((e): e is AnswerEvent => e.type === 'answer' && e.phase === 'placement' && e.skill.startsWith('math:'));

/** The math check-in: two problems a skill, moving up while he is right and down after a miss. */
function Checkin({ settings, events, math, onExit, onBreak }: { settings: Settings; events: LogEvent[]; math: MathSettings; onExit: () => void; onBreak: () => void }) {
  const [sid] = useBookmarkState('scoutId', () => 'math-checkin-' + crypto.randomUUID());
  const rng = useMemo(() => mulberry32(Date.now() % 2147483647), []);
  const [before] = useBookmarkState('priorPlacement', () => placementAnswers(events));
  const [mine, setMine] = useBookmarkState<AnswerEvent[]>('mine', []);
  const [started, setStarted] = useBookmarkState('scouting', false);
  const [misses, setMisses] = useBookmarkState('misses', 0);
  const all = [...before, ...mine];
  const skill = checkinNext(all, { known: math.known });
  const onSkill = mine.filter((a) => a.skill === skill).length;
  const [seed] = useBookmarkState('scoutSeed', () => Date.now() % 2147483647);
  const p = useMemo(() => skill ? makeProblem(skill, mulberry32(seed + mine.length)) : null, [skill, seed, mine.length]);
  const stopped = misses >= 2;
  useFlightLeg(started ? stopped || !skill ? 2 : onSkill + 1 : 0, 2);
  const forget = useForgetBookmark();
  useEffect(() => { if (stopped || !skill) forget?.(); }, [stopped, skill, forget]);
  if (!started) return <><Top /><main><div className="stack card center" style={{ maxWidth: 640, margin: '0 auto' }}>
    <Guide id={settings.guide} mood="happy" size={96} />
    <h1 style={{ margin: 0 }}>Math scouting trip</h1>
    <p style={{ margin: 0 }}>A few problems to find where your math path starts. No timer and no score. It is fine not to know some: that tells us where to begin.</p>
    <Btn className="primary big" autoFocus onPress={() => setStarted(true)}>Let's go</Btn>
  </div></main></>;
  if (stopped || !skill || !p) return <><Top /><main><div className="stack card center" style={{ maxWidth: 640, margin: '0 auto' }}>
    <Guide id={settings.guide} mood="happy" size={96} />
    <h1 style={{ margin: 0 }}>{stopped ? 'Good place to stop' : 'Your math path is ready'}</h1>
    <p style={{ margin: 0 }}>{stopped ? 'Your scouting is saved. We will pick up from here next time.' : 'Next time you choose Math, you start on the first step that is right for you.'}</p>
    <Btn className="primary big" autoFocus onPress={onExit}>Back to my island</Btn>
  </div></main></>;
  return <>
    <Top label="Scouting trip" />
    <main className="stack math-lesson">
      <div className="row"><span className="chip">{MATH_NAME[skill]}</span><span className="muted">Scouting · problem {onSkill + 1} of 2</span></div>
      <Bookmark name="math-answer" page={sid + mine.length}><MathItem key={`${skill}-${mine.length}`} p={p} phase="placement" guide={settings.guide} rng={rng} onDone={(r) => {
        const a = { type: 'answer', session: sid, item: `gen-${sid}-${mine.length}`, skill, phase: 'placement', correct: r.correct, hint: 0, tries: r.tries, ms: r.ms, format: 'keypad', module: 'math' } as const;
        void log(a);
        setMine((m) => [...m, { ...a, id: `local-${m.length}`, ts: Date.now() } as AnswerEvent]);
        setMisses((x) => (r.correct ? 0 : x + 1));
      }} /></Bookmark>
    </main>
    <footer className="bottombar"><Btn className="quiet" onPress={() => { stopSpeaking(); onBreak(); }}><span className="ico" aria-hidden>⏸️</span><span className="lbl">I need a break</span></Btn><span className="spacer" /></footer>
  </>;
}

type Step = { p: MathProblem; phase: Phase; choices?: boolean } | { watch: MathProblem };

type MathProps = { settings: Settings; events: LogEvent[]; progress: Progress; math: MathSettings; onExit: () => void; onBreak: (why: 'break' | 'rapid') => void };
export function MathSession(props: MathProps) {
  const { known, opened, stories } = props.math;
  return <Bookmark name="math" page={JSON.stringify([known, opened, stories])}><MathFlight {...props} /></Bookmark>;
}

function MathFlight({ settings, events, progress, math, onExit, onBreak }: MathProps) {
  const forget = useForgetBookmark();
  const [state] = useBookmarkState('path', () => deriveMath(events, { opened: math.opened, known: math.known, stories: math.stories }));
  // LTF-42 pilot: on a pilot step, he picks where today's problems happen; his interests come first.
  const pilot = !!math.stories && !!state.focus && (STORY_SKILLS as readonly string[]).includes(state.focus);
  const [setting, setSetting] = useBookmarkState<Setting | null>('setting', null);
  const [sid] = useBookmarkState('sid', () => 'math-' + crypto.randomUUID());
  const rng = useMemo(() => mulberry32(Date.now() % 2147483647), []);
  const [before] = useBookmarkState('before', () => ({ mastered: new Set(ALL_SKILLS.filter((s) => progress.skills[s].everMastered)), opened: progress.gateOpened, finished: finishedCount(progress) }));
  const [plan] = useBookmarkState<Step[]>('plan', () => {
    if (!state.checkin.done) return [];
    const out: Step[] = [];
    for (const s of state.recheck) out.push({ p: makeProblem(s, rng), phase: 'recheck' }, { p: makeProblem(s, rng), phase: 'recheck' });
    for (const s of state.review.slice(0, RULES.reviewsPerSession)) for (let k = 0; k < RULES.reviewItems; k++) out.push({ p: makeProblem(s, rng), phase: 'warmup' }); // three problems a review
    if (state.focus) {
      out.push({ watch: makeProblem(state.focus, rng) });
      const choices = state.skills[state.focus].choices; // LTF-43: a new skill starts with three choices
      for (let k = 0; k < TOGETHER; k++) out.push({ p: makeProblem(state.focus, rng), phase: 'together', choices });
      for (let k = 0; k < YOURTURN; k++) out.push({ p: makeProblem(state.focus, rng), phase: 'yourturn', choices });
    }
    return out;
  });
  const [idx, setIdx] = useBookmarkState('idx', 0);
  useFlightLeg(idx, plan.length);
  const [rapidBreak, setRapidBreak] = useState(false);
  const leaveDone = () => { forget?.(); onExit(); };
  useEffect(() => { if (rapidBreak && idx < plan.length) onBreak('rapid'); }, [rapidBreak, idx]);
  const started = useBookmarkRef('started', false), rapidRun = useBookmarkRef('rapidRun', 0);
  useEffect(() => { if (state.checkin.done && idx >= plan.length) forget?.(); }, [state, idx, plan, forget]);
  if (!state.checkin.done) return <Checkin settings={settings} events={events} math={math} onExit={onExit} onBreak={() => onBreak('break')} />;
  if (!plan.length) return <><Top /><main><div className="stack card center" style={{ maxWidth: 640, margin: '0 auto' }}>
    <h1 style={{ margin: 0 }}>Every math step is done for now</h1><p style={{ margin: 0 }}>Reviews come back when they are due.</p>
    <Btn className="primary big" autoFocus onPress={onExit}>Back to my island</Btn></div></main></>;
  if (pilot && !setting) return <><Top /><main className="stack" style={{ maxWidth: 720, margin: '0 auto', width: '100%' }}>
    <div className="guide-row"><Guide id={settings.guide} size={72} /><div className="bubble">Where should today's math problems happen? You can switch any problem to plain numbers.</div></div>
    <div className="today-cards" role="group" aria-label="Where the problems happen">
      {[...SETTINGS].sort((a, b) => Number(settings.interests.includes(b.topic as never)) - Number(settings.interests.includes(a.topic as never))).map((x) =>
        <Button key={x.id} className="tcard" onPress={() => setSetting(x)}><span className="temoji" aria-hidden>{x.emoji}</span>{x.name}</Button>)}
    </div>
  </main></>;
  if (idx >= plan.length) return <Finish sid={sid} plan={null} done={[]} settings={settings} events={events} progress={progress} before={before} onExit={leaveDone} module="math"
    talk="Ask: which problem was the trickiest today? How did you work it out?" />;
  const step = plan[idx];
  const begin = () => { if (!started.current) { started.current = true; void log({ type: 'session', session: sid, action: 'start', skill: state.focus ?? state.review[0], module: 'math' }); } };
  const label = 'watch' in step ? 'Watch' : step.phase === 'recheck' ? 'A quick check' : step.phase === 'warmup' ? 'Warm up' : step.phase === 'together' ? 'Together' : 'Your turn';
  const skill = 'watch' in step ? step.watch.skill : step.p.skill;
  return <>
    <Top label={`${label} · ${idx + 1} of ${plan.length}`} />
    <main className="stack math-lesson">
      <div className="row"><span className="chip">{MATH_NAME[skill]}</span></div>
      {'watch' in step ? <section className="card stack" aria-label="Watch a worked example">
        <p className="math-prompt">{step.watch.prompt}</p>
        {step.watch.bar && <FractionBar {...step.watch.bar} />}
        <ol className="math-steps">{workedSteps(step.watch).map((s) => <li key={s}>{s}</li>)}</ol>
        <div className="row"><SpeakBtn lines={workedSteps(step.watch)} k={'w-' + step.watch.prompt} /><span className="spacer" /><Btn className="primary big" autoFocus onPress={() => { begin(); setIdx(idx + 1); }}>Got it <span aria-hidden>→</span></Btn></div>
      </section>
        : <Bookmark name="math-answer" page={sid + ':' + idx}><MathItem key={idx} plain={step.phase === 'yourturn' && plan.slice(0, idx).filter(s => 'phase' in s && s.phase === 'yourturn').length % 2 === 1} p={step.p} phase={step.phase} guide={settings.guide} ramp={step.choices} guessCheck={settings.guessCheck !== false} rng={rng}
          story={setting && step.p.skill === state.focus && (step.phase === 'together' || step.phase === 'yourturn') ? { lines: storyFor(step.p, setting), emoji: setting.emoji } : undefined} onDone={(r) => {
          begin();
          void log({ type: 'answer', session: sid, item: `gen-${sid}-${idx}`, skill: step.p.skill, phase: step.phase, correct: r.correct, hint: r.hint, tries: r.tries, ms: r.ms, format: r.format, module: 'math',
            ...(r.shown ? { shown: true } : {}), ...(r.rapid ? { rapid: true } : {}), ...(r.view ? { view: r.view } : {}), points: pointsFor({ correct: r.correct, shown: r.shown, rapid: r.rapid }) });
          // As in reading (LTF-38): two fast wrong answers in a row end the session kindly.
          rapidRun.current = r.rapid && !r.correct ? rapidRun.current + 1 : 0;
          if (rapidRun.current >= 2) { void log({ type: 'session', session: sid, action: 'stop', reason: 'rapid', module: 'math' }); rapidRun.current = 0; setRapidBreak(true); }
          setIdx(idx + 1);
        }} /></Bookmark>}
    </main>
    <footer className="bottombar"><Btn className="quiet" onPress={() => { stopSpeaking(); if (started.current) void log({ type: 'session', session: sid, action: 'stop', reason: 'break', module: 'math' }); onBreak('break'); }}>
      <span className="ico" aria-hidden>⏸️</span><span className="lbl">I need a break</span></Btn><span className="spacer" /></footer>
  </>;
}

