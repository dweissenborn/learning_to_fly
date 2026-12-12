import { useFlightLeg } from './flight/ActivitySky';
// One session: the same seven steps in the same order, stoppable at any point without penalty.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import type { Item, LogEvent, SkillId, Strand } from '@wayfinder/schema';
import { pointsFor, minReadMs, flightPeak, ALL_SKILLS, checkupDue, choices, flightPoints, gate, isInterest, levelFor, levelPeak, mulberry32, planCheckup, planGateCheck, planSession, RULES, strandOf, testFlight, type Choice, type Progress, type SessionPlan, type StepName, type WordCard as WordCardT } from '@wayfinder/engine';
import { addNote, buildId, db, log, saveBuild, saveSettings, type GuideId, type Settings } from './db';
import { itemPassage, pool, passageText, SKILL, STRAND } from './content';
import { ItemView, NextSlot, type HintMode, type Result } from './ItemView';
import { Guide, GUIDES, islandOf, PIECES, pieceById, freeTiles, type Placed } from './art';
import { Miniature } from './islands/Miniature';
import { BonusGame } from './arcade/Launch';
import { cartridges } from './arcade/games';
import { World } from './islands/World';
import { Btn, Lanterns, MoreGuide, SpeakBtn } from './ui';
import { BeatCard, cap, finishedCount, journeyNow, KoalaCard, PostcardCard, reachedStops, islandView, questDone } from './journey';
import { sfx, speak, stopSpeaking } from './media';
import { useActivity } from './activity';
import { GearCelebration, KitMeter } from './gear';
import { Bookmark, useBookmarkState } from './Bookmark';

type Step = 'plan' | 'choose' | 'warmup' | 'watch' | 'together' | 'yourturn' | 'gatecheck' | 'checkup' | 'finish';
const STEP_META: Record<Step, { label: string; icon: string; say: string }> = {
  plan: { label: 'Plan', icon: '🗺️', say: 'See the plan.' },
  choose: { label: 'Choose', icon: '👆', say: 'Pick where to go today.' },
  warmup: { label: 'Warm up', icon: '☀️', say: 'A few quick questions about things you have done before.' },
  watch: { label: 'Watch', icon: '👀', say: 'Your guide shows how to do it.' },
  together: { label: 'Together', icon: '🤝', say: 'We do some together. Hints will help you.' },
  yourturn: { label: 'Your turn', icon: '⭐', say: 'You do some on your own. Ask for help if you want it.' },
  gatecheck: { label: 'Peak check', icon: '🔭', say: 'Five questions about new stories. No hints this time.' },
  checkup: { label: 'Check-up flight', icon: '🛫', say: 'Six new texts. No hints, and no right or wrong. It shows how your reading is growing.' },
  finish: { label: 'Finish', icon: '🏁', say: 'See what you did, and add something to your island.' },
};
const LESSON: Step[] = ['plan', 'choose', 'warmup', 'watch', 'together', 'yourturn', 'finish'];
const CHECK: Step[] = ['plan', 'choose', 'gatecheck', 'finish'];
const CHECKUP: Step[] = ['plan', 'choose', 'checkup', 'finish'];

export function placedFrom(events: LogEvent[]): Placed[] {
  return events.flatMap((e) => (e.type === 'world' ? [{ piece: e.piece, x: e.x, y: e.y, id: e.id, ts: e.ts, island: e.island ?? 'home' }] : []));
}

// ---------------------------------------------------------------- carrying on after a reload (LTF-64)
/** Where an unfinished flight stood. Kept on this device only (kv "flight", never synced), and it holds no words of his own. */
export interface Flight {
  sid: string; ts: number; elapsed: number; mode: 'lesson' | 'check' | 'checkup'; step: Step; idx: number; watchStep: number; wordDone: boolean;
  plan: SessionPlan | null; checkItems: Item[]; done: { item: Item; phase: Step; r: Result }[]; asked: string[];
  before: { mastered: Set<SkillId>; opened: boolean; finished: number };
}
const flightItems = (f: Flight): Partial<Record<Step, Item[]>> =>
  f.plan ? { warmup: f.plan.warmup, together: f.plan.together, yourturn: [...f.plan.yourturn, ...f.plan.express] } : { [f.step]: f.checkItems };
/** A flight he can carry on: still unfinished in its own log, and every text it needs is still in the app (a new version may have changed them). */
export function waiting(f: Flight | undefined, events: readonly LogEvent[]) {
  if (!f || events.some(e => e.type === 'session' && e.session === f.sid && e.action === 'finish')) return undefined;
  return [...Object.values(flightItems(f)).flat(), ...(f.plan?.model ? [f.plan.model.item] : [])].every((i) => pool.passages.has(i.passage)) ? f : undefined;
}

type SessionProps = { strand?: Strand; settings: Settings; events: LogEvent[]; progress: Progress; onExit: () => void; onBreak: (why: 'break' | 'rapid') => void };

/** A flight cut short by a reload or a closed browser waits for him. He chooses: carry on where he was, or start a new one. */
export function Session(props: SessionProps) {
  const { settings, events } = props;
  const resuming = useRef(false);
  const [flight, setFlight] = useState<Flight | null>(); // undefined: still looking
  const [carry, setCarry] = useState(false);
  useEffect(() => { db.kv.get('flight').then((r) => setFlight(waiting(r?.value as Flight | undefined, events) ?? null), () => setFlight(null)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (flight === undefined) return null;
  if (!flight || carry) return <Flying {...props} resume={flight ?? undefined} />;
  const of = flightItems(flight)[flight.step]?.length;
  const say = `Your flight waited for you. You were on ${STEP_META[flight.step].label}${of ? `, question ${flight.idx + 1} of ${of}` : ''}. Everything you did is saved.`;
  const carryOn = async () => {
    if (resuming.current) return;
    resuming.current = true;
    if (flight.step !== 'choose') await db.transaction('rw', db.events, db.outbox, async () => {
      const activity = await db.events.filter(e => e.type === 'activity' && e.session === flight.sid && (e.kind === 'away' || e.kind === 'back')).toArray();
      let away = 0, back = 0;
      for (const e of activity) if (e.type === 'activity') {
        if (e.kind === 'away') away = Math.max(away, e.ts);
        if (e.kind === 'back' && e.from === 'away') back = Math.max(back, e.ts);
      }
      const left = away > back && away >= flight.ts ? away : 0;
      if (!left) await log({ type: 'activity', session: flight.sid, kind: 'away', step: flight.step as StepName });
      await log({ type: 'activity', session: flight.sid, kind: 'back', from: 'away', ms: Date.now() - (left || flight.ts) });
    });
    setCarry(true);
  };
  return <>
    <header className="topbar"><h1 style={{ margin: 0 }}>✈️ Your flight</h1><span className="spacer" /><Btn className="quiet" onPress={props.onExit}>Back to my island</Btn></header>
    <main id="main" className="stack">
      <div className="guide-row"><Guide id={settings.guide} size={72} mood="happy" /><div className="bubble">{say} <SpeakBtn lines={[say]} k="waiting" label="" className="small iconbtn" /></div></div>
      <Btn className="primary big" autoFocus onPress={carryOn}>Carry on where I was →</Btn>
      <div className="row"><Btn onPress={() => { void db.kv.delete('flight'); setFlight(null); }}>Start a new flight</Btn></div>
    </main>
  </>;
}

function Flying({ settings, events, progress, onExit, onBreak, resume, strand }: SessionProps & { resume?: Flight }) {
  const [step, setStep] = useState<Step>(resume?.step ?? 'plan');
  const [mode, setMode] = useState<'lesson' | 'check' | 'checkup'>(resume?.mode ?? 'lesson');
  const [plan, setPlan] = useState<SessionPlan | null>(resume?.plan ?? null);
  const [checkItems, setCheckItems] = useState<Item[]>(resume?.checkItems ?? []);
  const [idx, setIdx] = useState(resume?.idx ?? 0);
  const [watchStep, setWatchStep] = useState(resume?.watchStep ?? 0);
  const [helpTick, setHelpTick] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [wordDone, setWordDone] = useState(resume?.wordDone ?? false);
  const [done, setDone] = useState<{ item: Item; phase: Step; r: Result }[]>(resume?.done ?? []);
  const sid = useMemo(() => resume?.sid ?? crypto.randomUUID(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const started = useRef(!!resume && !['plan', 'choose'].includes(resume.step));
  const before = useMemo(() => resume?.before ?? ({ mastered: new Set(ALL_SKILLS.filter((s) => progress.skills[s].everMastered)), opened: progress.gateOpened, finished: finishedCount(progress) }), []); // eslint-disable-line react-hooks/exhaustive-deps
  // LTF-56 trial: now and then a block of sessions runs with one support fewer. The plan says so first, and he can keep it.
  const test = useMemo(() => testFlight(before.finished, settings.legLength, settings), []); // eslint-disable-line react-hooks/exhaustive-deps
  const off = test && settings.testKept !== test.block ? test.support : null;
  const sup = { pictures: settings.pictures && off !== 'pictures', readAloud: settings.readAloud && off !== 'readAloud' };
  const g = gate(progress, settings.gate);
  // LTF-14: an optional check-up flight about every ten sessions, from the stop he is at, while its pool lasts.
  const jn = journeyNow(finishedCount(progress), settings);
  const stopId = jn.here?.id ?? 'home';
  // LTF-20: on the way to a themed island, sessions lean toward its interests (a lean, not a filter: one pick in five still ignores interests).
  const interests = [...new Set([...settings.interests, ...((jn.next?.topics ?? []) as typeof settings.interests)])];
  const options = useMemo(() => {
    const out = choices(progress, g, Date.now());
    const ready = planCheckup({ pool, seen: new Map(), interests: [], allowThemes: settings.hardThemes, hidden: new Set(settings.hidden), rng: () => 0.5 }, stopId).length === RULES.checkupTexts;
    return checkupDue(progress) && ready ? [...out, { kind: 'checkup' } as Choice] : out;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const guide = settings.guide;
  const steps = mode === 'lesson' ? LESSON : mode === 'check' ? CHECK : CHECKUP;
  const points = flightPoints(events), peak = flightPeak(events);
  // LTF-38: fast wrong answers in a row, and when the session began (for ending on a success at a set time).
  const readingPage = useRef<HTMLElement>(null);
  // Carry on, word cards, and Next can all replace a scrolled screen.
  // Start at the question in both the page and phone reading area.
  useLayoutEffect(() => {
    readingPage.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }, [step, idx, wordDone]);
  const rapidRun = useRef(0);
  const [pauseAfterAnswer, setPauseAfterAnswer] = useState(false);
  const begun = useRef(resume ? Date.now() - resume.elapsed : 0); // time away does not count toward the set length

  const lists: Partial<Record<Step, Item[]>> = plan ? { warmup: plan.warmup, together: plan.together, yourturn: [...plan.yourturn, ...plan.express] } : mode === 'checkup' ? { checkup: checkItems } : { gatecheck: checkItems };
  const word = step === 'warmup' && idx === 0 && !wordDone ? plan?.word : undefined;
  const current = word ? undefined : lists[step]?.[idx];

  const choose = (c: Choice) => {
    const ctx = { pool, seen: progress.seen, interests, allowThemes: settings.hardThemes, hidden: new Set(settings.hidden), rng: mulberry32(Date.now() % 2147483647), tapped: tappedWords(events) };
    started.current = true;
    begun.current = Date.now();
    if (c.kind === 'checkup') {
      setCheckItems(planCheckup(ctx, stopId));
      setMode('checkup');
      log({ type: 'session', session: sid, action: 'start', checkup: true });
      go('checkup');
      return;
    }
    if (c.kind === 'gatecheck') {
      setCheckItems(planGateCheck(ctx));
      setMode('check');
      log({ type: 'session', session: sid, action: 'start', strand: 'narrative', gatecheck: true });
      go('gatecheck');
      return;
    }
    const p = planSession(progress, ctx, c.strand, Date.now(), settings.yourTurn);
    setPlan(p);
    log({ type: 'session', session: sid, action: 'start', strand: c.strand, skill: p.skill });
    go(p.warmup.length ? 'warmup' : 'watch', p);
  };

  const go = (s: Step, p: SessionPlan | null = plan) => {
    stopSpeaking();
    setIdx(0);
    if (s === 'watch' && !p?.model) s = 'together';
    if (s === 'together' && !p?.together.length) s = 'yourturn';
    if (s === 'yourturn' && p && !p.yourturn.length && !p.express.length) s = 'finish';
    if (settings.rewardPace === 'step' && !['plan', 'choose', 'warmup'].includes(s)) sfx.lantern();
    setStep(s);
  };
  const nextPhase = (s: Step) => go(({ warmup: 'watch', watch: 'together', together: 'yourturn', yourturn: 'finish', gatecheck: 'finish', checkup: 'finish' } as Record<string, Step>)[s] ?? 'finish');

  // A new skill's first guided item shows its clue at once; after that, the usual wait (LTF-01).
  const clueAtOnce = step === 'together' && idx === 0 && !!plan?.newSkill && settings.clueFirst;
  const onDone = (item: Item, r: Result) => {
    const phase = step as 'warmup' | 'together' | 'yourturn' | 'gatecheck' | 'checkup';
    // LTF-38: a first tap faster than the question could be read is a guess: it is set aside and earns nothing.
    const rapid = settings.guessCheck !== false && item.tier !== 'express' && r.firstMs < minReadMs(item);
    // LTF-49: after "I'm not sure" a grown-up helps, so the answer counts as helped, like the clue.
    const asked = askedOn.current.has(item.id);
    if (asked) r = { ...r, correct: false };
    log({
      type: 'answer', session: sid, item: item.id, skill: item.skill, phase, correct: r.correct, hint: r.hint, tries: r.tries, ms: r.ms, format: item.format, ...(asked ? { asked: true } : {}),
      transfer: !!item.transfer, interest: isInterest(pool, item, settings.interests), readAloud: sup.readAloud, pictures: sup.pictures, level: item.level, ...(phase === 'together' ? { delay: clueAtOnce ? 0 : settings.hintDelay } : {}), ...(r.rubric !== undefined ? { rubric: r.rubric } : {}),
      ...(item.reason && r.hint >= 2 ? { card: true } : {}),
      ...(r.shown ? { shown: true } : {}), ...(rapid ? { rapid: true } : {}), points: pointsFor({ correct: r.correct, shown: r.shown, rapid }),
    });
    if (r.note) addNote({ kind: 'answer', personal: !!item.personal, item: item.id, title: item.prompt, text: r.note });
    setDone((d) => [...d, { item, phase, r }]);
    if (settings.rewardPace === 'item') sfx.lantern();
    // LTF-38: two fast wrong answers in a row end the session kindly. Never a "slow down".
    rapidRun.current = rapid && !r.firstRight ? rapidRun.current + 1 : 0;
    if (rapidRun.current >= 2) setPauseAfterAnswer(true);
    // LTF-38: a grown-up can end sessions on a success after a set time, before guessing tends to start.
    if (mode === 'lesson' && settings.endAt && r.firstRight && Date.now() - begun.current >= settings.endAt * 60_000) return go('finish');
    if (idx + 1 < (lists[step]?.length ?? 0)) setIdx(idx + 1);
    else nextPhase(step);
  };

  // LTF-38: "I need a break" is honoured at once, every time, and he goes to the lounge. Everything is saved.
  const takeBreak = (why: 'break' | 'rapid') => {
    stopSpeaking();
    if (started.current && step !== 'finish') log({ type: 'session', session: sid, action: 'stop', reason: why });
    onBreak(why);
  };

  const idle = useActivity(sid, step as StepName, current?.id, started.current);
  // LTF-49: "I'm not sure": the guide tells him to ask a grown-up (a name a grown-up can set), and the grown-ups see where.
  const helper = settings.helper?.trim() || 'a grown-up';
  const askedOn = useRef(new Set<string>(resume?.asked));
  const [asking, setAsking] = useState<string | null>(null);
  // LTF-64: where he is, kept on this device after every move, so a reload or a closed browser does not lose the flight.
  // A finish closes this bookmark. Starting a different flight replaces it.
  // ponytail: a reload in the instant between an answer and this write asks that question once more; write inside onDone if it ever shows.
  useEffect(() => {
    if (step === 'plan' || step === 'finish') return;
    const f: Flight = { sid, ts: Date.now(), elapsed: Date.now() - begun.current, mode, step, idx, watchStep, wordDone, plan, checkItems, before, asked: [...askedOn.current],
      done: done.map((d) => ({ ...d, r: { ...d.r, note: undefined } })) }; // his own words stay in the notes, with their own time limit
    db.kv.put({ key: 'flight', value: f }).catch(() => {});
  }, [step, idx, watchStep, wordDone, done, asking]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pauseAfterAnswer && step !== 'finish') takeBreak('rapid'); }, [pauseAfterAnswer, step]); // the next question is now bookmarked
  const notSure = () => {
    if (!current) return;
    askedOn.current.add(current.id);
    setAsking(current.id);
    void log({ type: 'activity', session: sid, kind: 'unsure', item: current.id, step: step as StepName });
    if (sup.readAloud) speak([`That's OK. Ask ${helper} to help you with this one.`], 'unsure');
  };

  // Read-to-me reads whatever is on screen.
  const readLines = word ? [`A word for today: ${word.word}.`, word.sentence, ...word.options]
    : current ? [...passageText(itemPassage(current).passage), current.prompt]
    : step === 'plan' ? planSpeech(steps, off).lines
    : step === 'choose' ? [STEP_META.choose.say, ...options.map(c => c.kind === 'checkup' ? 'Check-up flight'
      : c.kind === 'gatecheck' ? 'Peak check' : STRAND[c.strand].region + '. ' + STRAND[c.strand].intro)]
    : step === 'watch' && plan?.model ? [plan.model.steps[watchStep].say] : [STEP_META[step].say];
  // Asking between an independent answer and Next must not change its score.
  const helpOn = !!current && !answered && (step === 'warmup' || step === 'together' || step === 'yourturn');
  const hintMode: HintMode = step === 'together' ? 'auto' : step === 'gatecheck' || step === 'checkup' ? 'none' : 'request';
  const phaseItems = lists[step]?.length ?? 0;
  const withinStep = step === 'watch' && plan?.model ? watchStep / plan.model.steps.length : idx / Math.max(1, phaseItems);
  useFlightLeg(steps.indexOf(step) + (phaseItems || step === 'watch' ? withinStep : 0), steps.length - 1);

  return <>
    <header className="topbar">
      <Guide id={guide} size={56} mood={step === 'finish' ? 'happy' : 'idle'} />
      <nav aria-label="Today's plan">
        <ol className="schedule">
          {steps.map((s, i) => {
            const at = steps.indexOf(step);
            const skipped = (s === 'watch' && plan?.skipWatch) || (s === 'together' && plan?.skipTogether);
            return <li key={s} className={`${i < at ? 'done' : i === at ? 'now' : ''} ${skipped ? 'skipped' : ''}`} aria-current={i === at ? 'step' : undefined}>
              <span className="dot" aria-hidden>{STEP_META[s].icon}</span>{STEP_META[s].label}
              <span className="sr-only">{skipped ? ', skipped: you know this' : i < at ? ', done' : i === at ? ', now' : ''}</span>
            </li>;
          })}
        </ol>
        <span className="short-label schedule-current">{STEP_META[step].label} · Step {steps.indexOf(step) + 1} of {steps.length}</span>
        {settings.rewardPace === 'item' && phaseItems > 0 && <Lanterns total={phaseItems} lit={idx} />}
        {settings.rewardPace === 'step' && <Lanterns total={steps.length - 2} lit={Math.max(0, steps.indexOf(step) - 2)} />}
      </nav>
      <KitMeter points={points} peak={peak} />
    </header>

    <main id="main" ref={readingPage}>
      {idle && (helpOn || step === 'watch') && <div className="guide-row nudge appear toast" role="status">
        <Guide id={guide} mood="think" size={48} />
        <div className="bubble">{step === 'watch'
          ? <>Already know this one? Tap <b>Got it, skip</b>.</>
          : <>Still with me? I can read it to you, or give you a hint. Not sure? Ask {helper} for help.
            <span className="row" style={{ marginTop: '0.4rem' }}>
              <Btn className="small" onPress={() => speak(readLines, 'nudge')}><span aria-hidden>🔊</span> Read it to me</Btn>
              {helpOn && <Btn className="small" onPress={() => setHelpTick((t) => t + 1)}><span aria-hidden>💡</span> A hint</Btn>}
            </span></>}
        </div>
      </div>}
      {current && asking === current.id && <div className="guide-row nudge appear toast" role="status">
        <Guide id={guide} mood="happy" size={48} />
        <div className="bubble">That's OK. Ask {helper} to help you with this one.
          <span className="row" style={{ marginTop: '0.4rem' }}><Btn className="small" autoFocus onPress={() => setAsking(null)}>OK</Btn></span>
        </div>
      </div>}
      {step === 'plan' && <PlanStep guide={guide} steps={steps} off={off} onKeep={() => void saveSettings({ testKept: test!.block })} onGo={() => {
        const path = strand && options.find(c => c.kind === 'strand' && c.strand === strand);
        if (path) choose(path); else go('choose');
      }} />}
      {step === 'choose' && <ChooseStep options={options} onChoose={choose} guide={guide} />}
      {step === 'watch' && plan?.model && <div className="stack">
        <div className="guide-row"><Guide id={guide} mood={plan.model.steps[watchStep].reveal ? 'happy' : 'think'} size={72} />
          <div className="bubble appear" key={watchStep} aria-live="polite">
            <div className="muted" style={{ fontSize: '0.85rem' }}>{GUIDES[guide].name} shows how · {SKILL[plan.skill].name} · {watchStep + 1} of {plan.model.steps.length}</div>
            {plan.model.steps[watchStep].say}
          </div>
        </div>
        <ItemView item={plan.model.item} mode="demo" guide={guide} pictures={sup.pictures} demo={{ show: plan.model.steps[watchStep].show, reveal: plan.model.steps.slice(0, watchStep + 1).some((s) => s.reveal),
          fill: plan.model.steps.slice(0, watchStep + 1).flatMap((s) => (s.fill ? [s.fill] : [])) }} />
        <NextSlot>
          {/* He does not need a thing shown twice: one press skips the rest of the demo. */}
          <Btn className="quiet" onPress={() => { void log({ type: 'activity', session: sid, kind: 'skip-demo', step: 'watch' }); nextPhase('watch'); }}>Got it, skip</Btn>
          {watchStep > 0 && <Btn className="quiet" onPress={() => setWatchStep(watchStep - 1)}>← Back</Btn>}
          {watchStep + 1 < plan.model.steps.length
            ? <Btn className="primary big" autoFocus onPress={() => { setWatchStep(watchStep + 1); if (sup.readAloud) speak([plan.model!.steps[watchStep + 1].say], 'watch'); }}>Next →</Btn>
            : <Btn className="primary big" autoFocus onPress={() => nextPhase('watch')}>Now we do it together →</Btn>}
        </NextSlot>
      </div>}
      {word && <Bookmark name="reading-word" page={sid}><WordCard sid={sid} card={word} guide={guide} onDone={() => setWordDone(true)} /></Bookmark>}
      {current && <div className="stack">
        {idx === 0 && plan && (step === 'together' || step === 'yourturn') && (plan.skipWatch || plan.skipTogether) && (step === 'yourturn' || !plan.skipTogether) &&
          <div className="feedback good appear"><Guide id={guide} mood="happy" size={44} /><span>{
            plan.skipTogether ? 'You already know how to do this, so we skip ahead. More of your own instead.' : 'You already know how to do this, so we skip the example today.'
          }</span></div>}
        <div className="row muted" style={{ fontWeight: 700 }}>
          <span className={`chip strand-${strandOf(current.skill)}`} style={{ background: 'var(--s-soft)', color: 'var(--s-deep)' }}>{STRAND[strandOf(current.skill)].icon} {SKILL[current.skill].name}</span>
          <span>{STEP_META[step].label} · {idx + 1} of {phaseItems}</span>
          {(step === 'gatecheck' || step === 'checkup') && <span>· no hints this time</span>}
        </div>
        <Bookmark name="reading-answer" page={sid + step + idx + current.id}><ItemView key={current.id} item={current} mode={hintMode} guide={guide} hintDelay={settings.hintDelay} clueAtOnce={clueAtOnce} pictures={sup.pictures} helpTick={helpTick}
          whosWho={{ setting: settings.whosWho ?? 'auto', n4Mastered: progress.skills.N4.everMastered, names: !!settings.namesLevel1 }}
          autoRead={sup.readAloud} praiseIndex={done.length} onAnswered={setAnswered} onDone={(r) => onDone(current, r)} /></Bookmark>
      </div>}
      {step === 'finish' && <Finish sid={sid} plan={plan} done={done} settings={settings} events={events} progress={progress} before={before} onExit={onExit} />}
    </main>

    {step !== 'finish' && <footer className="bottombar no-print">
      <Btn className="quiet" aria-label="I need a break" onPress={() => takeBreak('break')}><span className="ico" aria-hidden>⏸️</span><span className="lbl wide-label">I need a break</span><span className="short-label">Break</span></Btn>
      <SpeakBtn lines={readLines} k="bar" shortLabel="Listen" />
      <Btn isDisabled={!helpOn} onPress={() => setHelpTick((t) => t + 1)}><span className="ico" aria-hidden>💡</span><span className="lbl">Help</span></Btn>
      <Btn isDisabled={!helpOn} aria-label="I'm not sure" onPress={notSure}><span className="ico" aria-hidden>🙋</span><span className="lbl wide-label">I'm not sure</span><span className="short-label">Ask</span></Btn>
      <span className="spacer" />
      <span id="bar-next" className="row" style={{ gap: '0.6rem' }} />
    </footer>}

    <GearCelebration peak={peak} guide={guide} seen={settings.kitSeen ?? 0} />

  </>;
}

function planSpeech(steps: Step[], off: 'pictures' | 'readAloud' | null) {
  const say = `Here is today's plan. There are ${steps.length} steps. It takes about ten minutes. You can stop at any time.`;
  const test = off === 'pictures' ? 'Test flight: no pictures with the answers for a few flights. Points stay the same.'
    : off === 'readAloud' ? "Test flight: I won't read aloud by myself for a few flights. Tap 🔊 to hear any part. Points stay the same." : '';
  return { say, test, lines: [say, ...(test ? [test] : []), ...steps.map(s => STEP_META[s].label + '. ' + STEP_META[s].say)] };
}

function PlanStep({ guide, steps, off, onKeep, onGo }: { guide: Settings['guide']; steps: Step[]; off: 'pictures' | 'readAloud' | null; onKeep: () => void; onGo: () => void }) {
  const { say, test, lines } = planSpeech(steps, off);
  return <div className="stack reading-plan">
    <div className="guide-row"><Guide id={guide} size={72} /><div className="bubble">{say} <SpeakBtn lines={lines} k="plan" label="" className="small iconbtn" /></div></div>
    {test && <div className="card row test-flight" role="note"><span aria-hidden>🧪</span><span>{test}</span>
      <Btn className="quiet small" onPress={onKeep}>{off === 'pictures' ? 'Keep my pictures' : 'Keep reading aloud'}</Btn></div>}
    <ol className="card stack" style={{ listStyle: 'none', margin: 0 }}>
      {steps.map((s, i) => <li key={s} className="row" style={{ flexWrap: 'nowrap' }}>
        <span className="chip" style={{ minWidth: 34, justifyContent: 'center' }}>{i + 1}</span>
        <span style={{ fontSize: '1.5rem' }} aria-hidden>{STEP_META[s].icon}</span>
        <span><b>{STEP_META[s].label}.</b> {STEP_META[s].say}</span>
      </li>)}
    </ol>
    <Btn className="primary big" onPress={onGo}>Let's go →</Btn>
  </div>;
}

function ChooseStep({ options, onChoose, guide }: { options: Choice[]; onChoose: (c: Choice) => void; guide: Settings['guide'] }) {
  return <div className="stack">
    <div className="guide-row"><Guide id={guide} size={72} /><div className="bubble">Where do you want to go today?</div></div>
    <div className="choose">
      {options.map((c) => c.kind === 'checkup'
        ? <Button key="checkup" className="ccard" onPress={() => onChoose(c)}>
          <span className="cico" aria-hidden>🛫</span><span className="cname">Check-up flight</span>
          <span>Six new texts about where you are on your journey. No hints, and no right or wrong. You can do it now or another day.</span>
        </Button>
        : c.kind === 'gatecheck'
        ? <Button key="gate" className="ccard strand-philosophical" onPress={() => onChoose(c)}>
          <span className="cico" aria-hidden>🔭</span><span className="cname">Peak check</span>
          <span>Five questions about stories you have not read yet. No hints. If you get most of them, Lantern Peaks open.</span>
        </Button>
        : <Button key={c.strand} className={`ccard strand-${c.strand}`} onPress={() => onChoose(c)}>
          <span className="cico" aria-hidden>{STRAND[c.strand].icon}</span>
          <span className="cname">{STRAND[c.strand].region}</span>
          <span>{STRAND[c.strand].intro}</span>
          <span className="muted"><b>Next:</b> {SKILL[c.skill].name}</span>
        </Button>)}
    </div>
  </div>;
}

// ---------------------------------------------------------------- finish: name the skill, grow the world, hand over to the adult (R7, R9)
/** LTF-61 pilot: one story told back from memory with its story-map tiles. No text, no hints, no right or wrong shown, and he can skip. */
function TellItBack({ item, scene, guide, onDone }: { item: Item; scene: boolean; guide: GuideId; onDone: (correct?: boolean) => void }) {
  const p = pool.passages.get(item.passage)!;
  return <div className="stack" aria-label="Tell it back">
    <div className="guide-row"><Guide id={guide} size={64} /><div className="bubble">Tell it back: what do you remember about "{p.title}"? No peeking, and it is fine to skip.</div></div>
    {scene && p.picture && <div className="card center"><span role="img" aria-label={`A picture of the story: ${p.title}`} style={{ fontSize: '4rem', lineHeight: 1 }}>{p.picture}</span></div>}
    <ItemView key={item.id} item={item} mode="none" guide={guide} noPassage onDone={(r) => onDone(r.correct)} />
    <div className="row"><Btn className="quiet" onPress={() => onDone()}>Skip this</Btn></div>
  </div>;
}

/** LTF-60: would he like to come back tomorrow? Asked once after a finished session, never required; engagement, kept apart from reading. */
function AgainTomorrow({ sid, guide }: { sid: string; guide: GuideId }) {
  const [said, setSaid] = useState(false);
  const ask = 'Would you like to fly again tomorrow?';
  const answer = (like: 'like' | 'unsure' | 'dislike') => { setSaid(true); void log({ type: 'activity', session: sid, kind: 'again', like }); };
  return <section className="card stack" aria-label="Again tomorrow?">
    <div className="guide-row"><Guide id={guide} size={48} /><div className="bubble" aria-live="polite">{said ? 'Thanks for telling me.' : ask}</div></div>
    {!said && <div className="tiles" role="group" aria-label={ask}>
      {([['like', '🙂', 'Yes'], ['unsure', '🤔', 'Maybe'], ['dislike', '😐', 'Not tomorrow']] as const).map(([k, e, t]) =>
        <Button key={k} className="tile" onPress={() => answer(k)}><span className="temoji" aria-hidden>{e}</span>{t}</Button>)}
    </div>}
  </section>;
}

type FinishProps = {
  sid: string; plan: SessionPlan | null; done: { item: Item; phase: Step; r: Result }[]; settings: Settings; events: LogEvent[]; progress: Progress;
  before: { mastered: Set<SkillId>; opened: boolean; finished: number }; onExit: () => void;
  /** LTF-41: another module's session (math) finishes here too, with its own note for the grown-up. */
  module?: string; talk?: string;
};
export type Reward = Pick<FinishProps, 'sid' | 'plan' | 'done' | 'before' | 'module' | 'talk'>;
export function Finish(props: FinishProps & { resumed?: boolean }) {
  const name = props.module ?? 'reading';
  const key = 'reward:' + name;
  const [reward] = useState<Reward>(() => ({
    sid: props.sid, plan: props.plan, module: props.module, talk: props.talk,
    done: props.done.map(d => ({ ...d, r: { ...d.r, note: undefined } })),
    before: props.resumed ? props.before : { ...props.before, finished: props.progress.sessions.filter(s => s.id !== props.sid && s.finished).length },
  }));
  useEffect(() => { void db.kv.put({ key, value: reward }); }, [key, reward]);
  const leave = () => {
    void db.kv.bulkDelete([key, 'bookmark:reward-' + name]);
    props.onExit();
  };
  return <Bookmark name={'reward-' + name} page={props.sid}><RewardScreen {...props} before={reward.before} onExit={leave} /></Bookmark>;
}
function RewardScreen({ sid, plan, done, settings, events, progress, before, onExit, module, talk: talkFor }: FinishProps) {
  const logged = useRef(false);
  useEffect(() => {
    if (logged.current || events.some(e => e.type === 'session' && e.session === sid && e.action === 'finish')) return;
    logged.current = true;
    log({ type: 'session', session: sid, action: 'finish', ...(module ? { module } : {}) });
    sfx.finish();
  }, [sid]);
  const [savedStage, setStage] = useBookmarkState<'pick' | 'place' | 'done'>('stage', 'pick');
  // LTF-61 pilot: "Tell it back" after a story session, from memory (no text), with the story's scene every other session.
  const [retell] = useState(() => {
    if (!settings.retell || !plan || strandOf(plan.skill) !== 'narrative') return undefined;
    for (const pid of [...new Set(done.map((d) => d.item.passage))].reverse()) {
      const models = new Set([...pool.models.values()].map((m) => m.item)); // not a worked example he just watched being filled in
      const item = [...pool.items.values()].find((i) => i.format === 'storymap' && i.passage === pid && !i.checkup && !i.gatecheck && !models.has(i.id));
      if (item) return { item, scene: before.finished % 2 === 0 };
    }
    return undefined;
  });
  const [retold, setRetold] = useBookmarkState('retold', !retell);
  const [choice, setPiece] = useBookmarkState<string | null>('piece', null);
  const savingPiece = useRef(false);
  const [placeFailed, setPlaceFailed] = useState(false);
  const placed = placedFrom(events);
  // The committed reward wins even when he left before the board saved.
  const earned = placed.find(p => p.id === buildId(sid));
  const piece = earned?.piece ?? choice;
  const stage = earned ? 'done' : savedStage;
  const fresh = earned?.id;
  // The log updates a moment after the last answer, so a passed peak check is also read from this session's own answers.
  const checkPassed = !plan && done.length >= 5 && done.filter((d) => d.r.correct).length / done.length >= 0.8;
  const peaksOpen = progress.gateOpened || settings.gate === 'open' || checkPassed;
  // The journey: this session counts as finished, so it may bring an arrival or a new koala.
  const prev = journeyNow(before.finished, settings);
  const now = journeyNow(before.finished + 1, settings);
  // An arrival on the way to Australia, or (LTF-30) at a stop of the keeper arc.
  const arrivedStop = now.stop > prev.stop ? now.here : now.arc && now.arc.stop > (prev.arc?.stop ?? 0) ? now.arc.here
    : now.trip && now.trip.stop > (prev.trip?.stop ?? 0) ? now.trip.here : null; // LTF-30, LTF-27
  useEffect(() => { if (now.arc && !prev.arc) void log({ type: 'activity', session: sid, kind: 'arc' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // LTF-36: what he builds today goes on the island he is on now (the new one, if he just arrived).
  const isle = earned?.island ?? islandOf(now.here.id);
  const lit = litFrom(progress);
  const onIsle = placed.filter((p) => p.island === isle);
  // LTF-46: what this session did on the quest of the island it started on, and then what building did here.
  // The session that ends a leg is the last of his stay, so it finishes the quest of the island he is leaving (LTF-47).
  const builtNow = new Set(onIsle.map((p) => p.piece));
  const [builtBefore] = useState(builtNow);
  const from = islandOf(prev.here.id), stayed = from === isle;
  const before0 = islandView(from, prev, settings, lit, builtBefore);
  const afterSession = islandView(from, now, settings, lit, builtBefore);
  const view = islandView(isle, now, settings, lit, builtNow);
  const stepsDone = (a: typeof view, b: typeof view) => a.def.steps.filter((_, i) => a.state.done[i] && !b.state.done[i]);
  const opensNow = stepsDone(afterSession, before0), builtDone = stayed ? stepsDone(view, afterSession) : [];
  const partly = stayed ? view.def.steps.filter((s, i) => !afterSession.state.done[i] && afterSession.state.count[i] > before0.state.count[i] && s.then) : [];
  const keepsake = before0.def.keepsake && !questDone(before0.state) ? before0.def.keepsake : undefined;
  const stepLine = (s: (typeof opensNow)[number]) => <div key={s.text} className="ican-new appear">🗝️ {s.text} {s.place ? `${s.place.name} is open on ${before0.def.name} now.` : 'Done.'}</div>;
  const koalaMet = prev.arrived && now.koala ? now.koala : null;
  const shore = freeTiles(onIsle, peaksOpen, true, view.def, view.state);
  const inland = freeTiles(onIsle, peaksOpen, false, view.def, view.state);
  const spotsFor = (id: string) => pieceById.get(id)?.beach ? shore : inland;
  const reached = new Set([...reachedStops(now.stop, settings, now.arc?.stop), ...(now.trip?.places ?? [])]);
  const avail = PIECES.filter(p => (p.region !== 'philosophical' || peaksOpen) && (!p.stop || reached.has(p.stop)) && spotsFor(p.id).length);
  const [offers] = useBookmarkState('offers', () => {
    const rng = mulberry32([...sid].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7));
    const owned = new Set(onIsle.map((p) => p.piece));
    const out: string[] = arrivedStop?.souvenir ? [arrivedStop.souvenir] : [];
    const add = (list: typeof PIECES) => {
      const c = list.filter((p) => !out.includes(p.id)).map((p) => ({ p, k: (owned.has(p.id) ? 1 : 0) + rng() * 0.9 })).sort((a, b) => a.k - b.k)[0];
      if (c) out.push(c.p.id);
    };
    const build = view.def.steps.find((s, i) => s.build && !view.state.done[i])?.build; // LTF-46: a quest step to build
    if (build && avail.some((p) => p.id === build) && !out.includes(build)) out.push(build);
    else add(avail.filter((p) => view.def.pieces.includes(p.id))); // LTF-36: something that belongs on this island
    add(avail.filter((p) => p.region === (plan?.strand ?? 'philosophical')));
    add(avail.filter((p) => p.topic && settings.interests.includes(p.topic as never)));
    while (out.length < 3 && avail.some(p => !out.includes(p.id))) add(avail);
    return out;
  });
  // An older offer may be for a full beach, or another tab took the last
  // spot. Always offer something that can actually be saved.
  const choicesHere = offers.filter(id => spotsFor(id).length);
  for (const p of avail) {
    if (choicesHere.length >= 3) break;
    if (!choicesHere.includes(p.id)) choicesHere.push(p.id);
  }

  const newly = ALL_SKILLS.filter((s) => progress.skills[s].everMastered && !before.mastered.has(s));
  const levelNow = plan ? levelFor(progress.skills[plan.skill], pool) : 0;
  // A miss steps him down a level, so climbing back to one he had reached is not a new unlock.
  const peakBefore = plan ? levelPeak({ ...progress.skills[plan.skill], answers: progress.skills[plan.skill].answers.filter((x) => x.session !== sid) }, pool) : 0;
  const opened = (progress.gateOpened || checkPassed) && !before.opened;
  const own = done.filter((d) => d.phase === 'yourturn' || d.phase === 'gatecheck' || d.phase === 'checkup');
  const warm = [...new Set(done.filter((d) => d.phase === 'warmup').map((d) => SKILL[d.item.skill].name))];
  // LTF-56 (GAP-07): the supports he had on, read from this session's answers (so a test flight shows what was really on).
  const mine = events.filter((e) => e.type === 'answer' && e.session === sid);
  const used = ([['pictures', 'pictures'], ['readAloud', 'read-aloud']] as const).filter(([k]) => mine.some((e) => e.type === 'answer' && e[k])).map(([, name]) => name);
  const lines = [
    warm.length ? `You warmed up with ${warm.join(' and ')}.` : '',
    plan?.model ? `You watched ${GUIDES[settings.guide].name} show ${SKILL[plan.skill].name.toLowerCase()}.` : '',
    done.some((d) => d.phase === 'together') ? `You did ${done.filter((d) => d.phase === 'together').length} together with ${GUIDES[settings.guide].name}.` : '',
    own.length ? `You did ${own.length} on your own.` : '',
    plan && own.length ? SKILL[plan.skill].praise[0].replace('{focus}', 'the word') : '',
    used.length ? `Helpers you used today: ${used.join(' and ')}.` : '',
  ].filter(Boolean);

  const place = async (x: number, y: number) => {
    if (savingPiece.current) return;
    savingPiece.current = true;
    try {
      await saveBuild(sid, { type: 'world', piece: piece!, x, y, ...(isle === 'home' ? {} : { island: isle }) });
      sfx.place();
      setStage('done');
    } catch {
      savingPiece.current = false;
      setPlaceFailed(true);
    }
  };
  const autoPlace = () => {
    const p = pieceById.get(piece!)!;
    const want = p.beach ? 'beach' : p.region === 'functional' ? 'town' : p.region === 'narrative' ? 'forest' : 'peaks';
    const free = spotsFor(p.id);
    const best = free.filter((t) => t.region === want).sort((a, b) => Math.abs(a.r - 5) + Math.abs(a.c - 5) - (Math.abs(b.r - 5) + Math.abs(b.c - 5)))[0] ?? free[0];
    if (best) place(best.c, best.r);
    else setStage('pick');
  };
  const talk = talkFor ?? (plan ? SKILL[plan.skill].talk : 'Ask: which of today\'s stories was the most interesting? Why?');

  if (retell && !retold) return <TellItBack {...retell} guide={settings.guide} onDone={(correct) => { if (correct !== undefined) void log({ type: 'activity', session: sid, kind: 'retell', item: retell.item.id, scene: retell.scene, correct }); setRetold(true); }} />;

  if (stage === 'place' && piece && spotsFor(piece).length) return <div className="stack reward-view">
    <div className="guide-row"><Guide id={settings.guide} size={64} /><div className="bubble">Pick a number to put your {pieceById.get(piece!)?.name.replace(/^the /i, '').toLowerCase()} there. Or I can choose a spot.</div></div>
    <Btn className="quiet small" onPress={onExit}>Finish without adding a piece</Btn>
    {placeFailed && <p role="alert">That spot could not be saved. Try again.</p>}
    <World placed={onIsle} lit={lit} here={{}} peaksOpen={peaksOpen} placing={{ piece: piece!, onPlace: place }} island={view.def} state={view.state} />
    <div className="row"><Btn onPress={() => setStage('pick')}>← Pick a different one</Btn><span className="spacer" /><Btn className="primary big" onPress={autoPlace}>Choose a spot for me</Btn></div>
  </div>;

  if (stage === 'done') return <div className="stack reward-view">
    <div className="center stack card">
      <div className="done-badge" aria-hidden>🏁</div>
      <h1>All done for today.</h1>
      {piece && <p>Your {pieceById.get(piece)?.name.replace(/^the /i, '').toLowerCase()} is on {isle === 'home' ? 'the island' : view.def.name} now.</p>}
    </div>
    {builtDone.map(stepLine)}
    {keepsake && builtDone.length > 0 && questDone(view.state) && <div className="ican-new appear">{keepsake.icon} You finished the {view.def.name} quest. {cap(keepsake.name)} goes on your shelf on Home Island.</div>}
    <World placed={placedFrom(events).filter((p) => p.island === isle)} lit={lit} here={{}} peaksOpen={peaksOpen} fresh={fresh} island={view.def} state={view.state} />
    <BonusGame id={isle} rewardId={sid} game={cartridges[(before.finished + (module === 'math' ? 1 : 0)) % cartridges.length]} />
    <BeatCard now={now} settings={settings} />
    <AgainTomorrow sid={sid} guide={settings.guide} />
    <div className="card talk">
      <h3>For your grown-up</h3>
      <p style={{ margin: 0 }}>{talk}</p>
      {now.beat?.talk && <p style={{ margin: '0.5rem 0 0' }}>{now.beat.talk}</p>}
      {plan && strandOf(plan.skill) === 'narrative' && <p style={{ margin: '0.5rem 0 0' }}>
        <a className="btn small" href="/story-map.html" target="_blank" rel="noopener">🗺️ Print a paper story map</a> Some children do better on paper, so this stays an option.</p>}
      <MoreGuide open={settings.moreGuide !== false} />
    </div>
    <Btn className="primary big" autoFocus={!fresh} onPress={onExit}>Back to my island</Btn>
  </div>;

  return <div className="stack">
    <div className="guide-row"><Guide id={settings.guide} mood="happy" size={80} />
      <div className="bubble appear">
        <b>Here is what you did today.</b>
        <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.2rem' }}>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      </div>
    </div>
    {newly.map((s) => <div key={s} className="ican-new appear">⭐ New on your shelf: {SKILL[s].ican}</div>)}
    {plan && levelNow > plan.level && levelNow > peakBefore && <div className="ican-new appear">⬆️ Harder texts unlocked: level {levelNow} in {SKILL[plan.skill].name}.{levelNow >= 4 ? ' These are longer texts. You earned them.' : ''}</div>}
    {opened && <div className="ican-new appear strand-philosophical" style={{ background: 'var(--phi-soft)', color: 'var(--phi-deep)' }}>🏮 Lantern Peaks are open. A new part of your island is waiting.</div>}
    {opensNow.map(stepLine)}
    {partly.map((s) => <div key={s.text} className="ican-new appear">🗝️ {s.then}</div>)}
    {keepsake && questDone(afterSession.state) && <div className="ican-new appear">{keepsake.icon} You finished the {before0.def.name} quest. {cap(keepsake.name)} goes on your shelf on Home Island.</div>}
    {arrivedStop && <PostcardCard stop={arrivedStop} arrived />}
    {koalaMet && <KoalaCard koala={koalaMet} />}
    <h2>{choicesHere.length ? 'Pick one new thing for your island' : 'This island is full. Come and see what you built!'}</h2>
    <Btn className="quiet small" onPress={onExit}>Finish without adding a piece</Btn>
    <div className="pieces">
      {choicesHere.map((id) => <Button key={id} className={`piece ${piece === id ? 'on' : ''}`} onPress={() => { setPiece(id); setStage('place'); }}>
        <Miniature piece={id} />{pieceById.get(id)?.name}
      </Button>)}
    </div>
    <p className="muted">{isle === 'home' ? 'Your island' : view.def.name} has {onIsle.length} {onIsle.length === 1 ? 'thing' : 'things'} on it.</p>
  </div>;
}

/** LTF-04: words he tapped for their meaning, most tapped first. */
export function tappedWords(events: readonly LogEvent[]) {
  const n = new Map<string, number>();
  for (const e of events) if (e.type === 'activity' && e.kind === 'word-help' && e.word) n.set(e.word.toLowerCase(), (n.get(e.word.toLowerCase()) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([w]) => w);
}

/** LTF-04: a word for today, before the warm-up questions. A wrong pick only fades; nothing is scored. */
function WordCard({ sid, card, guide, onDone }: { sid: string; card: WordCardT; guide: GuideId; onDone: () => void }) {
  const [tried, setTried] = useBookmarkState<number[]>('tried', []);
  const [right, setRight] = useBookmarkState('right', false);
  const pick = (k: number) => {
    if (right || tried.includes(k)) return;
    if (k === card.answer) {
      setRight(true);
      void log({ type: 'activity', session: sid, kind: 'word-check', word: card.word, correct: tried.length === 0 });
    } else setTried((t) => [...t, k]);
  };
  const parts = card.sentence.split(new RegExp(`(\\b${card.word}\\b)`, 'i'));
  return <div className="stack">
    <div className="guide-row"><Guide id={guide} size={56} /><div className="bubble appear">A word for today: <b>{card.word}</b>. What does it mean here?
      <SpeakBtn lines={[`A word for today: ${card.word}.`, card.sentence, ...card.options]} k="word-card" label="" className="small iconbtn" /></div></div>
    <div className="card"><p className="prose" style={{ margin: 0, fontSize: '1.2rem' }}>{parts.map((t, i) => (i % 2 ? <b key={i} className="gloss on">{t}</b> : t))}</p></div>
    <div className="answers" role="group" aria-label="Meanings">{card.options.map((o, k) =>
      <Button key={k} className={`opt ${tried.includes(k) ? 'tried' : ''} ${right && k === card.answer ? 'right' : ''}`} onPress={() => pick(k)}>{o}</Button>)}</div>
    {right && <div className="feedback good appear"><Guide id={guide} mood="happy" size={44} /><span><span aria-hidden>{card.pic}</span> <b>{card.word}</b> means {card.options[card.answer]}.</span></div>}
    {tried.length > 0 && !right && <div className="feedback hint appear"><Guide id={guide} mood="think" size={44} /><span>Read the sentence again. What would make sense there?</span></div>}
    {right && <NextSlot><Btn className="primary big appear" autoFocus onPress={onDone}>Next <span aria-hidden>→</span></Btn></NextSlot>}
  </div>;
}

export function litFrom(p: Progress) {
  const f = (prefix: string) => [1, 2, 3, 4, 5, 6].map((n) => p.skills[`${prefix}${n}` as SkillId].everMastered);
  return { functional: f('F'), narrative: f('N'), philosophical: f('P') };
}
