import { useLayoutEffect, useRef, useState } from 'react';
import { useBookmarkRef, useBookmarkState } from '../Bookmark';
import { sfx, stopSpeaking } from '../media';
import { Btn } from '../ui';
import { chart, landmarks, names, routeOf, stops, type Leg, type Sign } from './starChart';
import { Animal, NightSky, SkyChoice, StarTrail } from './NightSky';
import { WhaleSong } from './WhaleSong';
import { RippleLink } from './RippleIsland';
import { FlightVoice } from './FlightVoice';
import { SeaVisitors, StampLink } from './replies/Visitors';
import './night.css';

type Draft = { plotting?: boolean; light: number; hint?: boolean; model?: boolean; missed?: boolean };
type ChartBook = {
  leg: Leg; page: 'flight' | 'arrival' | 'island'; finished: Leg[];
  drafts: Partial<Record<Leg, Draft>>;
};
const first: ChartBook = { leg: 'song', page: 'flight', finished: [], drafts: {} };

export function StarLink({ onPress }: { onPress: () => void }) {
  const book = useBookmarkRef('stars', first).current;
  const label = book.page === 'island' ? 'Visit Whalesong Island'
    : book.leg === 'song' && !book.drafts.song && !book.finished.length ? 'Follow the stars' : 'Continue night flight';
  return <Btn className="star-link" onPress={onPress}>
    <StarTrail /><span>{label}</span><span aria-hidden>➜</span>
  </Btn>;
}

export function NumberRail({ light, from, move, label = 'Landing light' }: {
  light: number; from: number; move: (n: number) => void; label?: string;
}) {
  return <div className="light-rail">
    <input type="range" min="0" max="10" step="1" value={light} onChange={e => move(Number(e.target.value))}
      aria-label={label} aria-valuetext={label === 'Landing light' ? 'Light ' + light : String(light)} />
    <div className="light-numbers" aria-hidden>
      {Array.from({ length: 11 }, (_, i) => <span key={i} data-start={i === from} data-lit={i === light}>{i}</span>)}
    </div>
  </div>;
}

const friends = { arch: 'Otter', tree: 'Moth', shell: 'Puffin' };
export function NightFlight({ onMail, onRipple, pictures }: { onMail: () => void; onRipple: () => void; pictures: boolean }) {
  const [book, save] = useBookmarkState('stars', first);
  const [singing, setSinging] = useState(false);
  const [replay, setReplay] = useState(0);
  const { leg, finished, drafts, page } = book;
  const clue = chart[leg];
  const route = routeOf(clue);
  const draft = drafts[leg] ?? { light: clue.from };
  const { light, plotting, hint, model, missed } = draft;
  const island = page === 'island', landed = page === 'arrival';
  const reading = page === 'flight' && !plotting;
  const feedback = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const count = stops.filter(id => finished.includes(id)).length;
  const title = island ? 'Whalesong Island' : landed ? clue.arrival : clue.title;

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [leg, page, plotting, singing]);

  useLayoutEffect(() => {
    if (missed || hint || model) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [missed, hint, model, reading]);

  function update(patch: Partial<Draft>) {
    stopSpeaking();
    save({ ...book, drafts: { ...drafts, [leg]: { ...draft, ...patch } } });
  }
  function visit(next?: Leg) {
    stopSpeaking(); sfx.place();
    save({ ...book, page: next ? 'flight' : 'island', leg: next ?? leg });
  }
  function choose(sign: Sign) {
    if (sign === clue.answer) { update({ plotting: true, hint: false }); sfx.good(); }
    else { update({ hint: true }); sfx.soft(); }
  }
  function move(to: number) {
    if (to === light) return;
    update({ light: to, missed: false });
    sfx.tap(to > light);
  }
  function fly() {
    if (light !== route.target) { update({ missed: true }); sfx.soft(); return; }
    stopSpeaking(); sfx.finish();
    const remaining = { ...drafts };
    delete remaining[leg];
    save({ leg, page: 'arrival', drafts: remaining, finished: finished.includes(leg) ? finished : [...finished, leg] });
  }

  const islandText = count < 3 ? 'Pip and Mum hear three friends. Pick one to help. You can fly back here any time.'
    : 'Otter lights the bay. Moth sleeps in the flowers. Puffin rings the bell. Pip and Mum sing for you!';
  const text = island ? islandText : landed ? clue.result : reading ? clue.note : clue.evidence;
  const prompt = island ? 'Who will you visit?' : landed ? '' : reading ? clue.ask : clue.course;
  const help = reading ? hint ? clue.hint : '' : missed
    ? 'You are at ' + light + '. Try going ' + (light < route.target ? 'right' : 'left') + ' from here.' : '';
  const spoken = [text, prompt, ...(reading ? clue.signs.map(sign => names[sign]) : []), help,
    ...(island ? stops.map(id => friends[id] + ' at the ' + landmarks[id]) : []),
    ...(!reading && page === 'flight' && model ? [route.model] : [])].filter(Boolean);

  if (singing) return <WhaleSong finished={finished} onExit={() => setSinging(false)} />;
  return <main className="mail-run night-run">
    <div className="row mail-head">
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <span className="spacer" />
      {island && finished.includes('mist') && <StampLink place="whalesong"/>}
      <span className="stamp-count">{island ? count + ' of 3 friends helped' : landed ? '★ Landed' : reading ? 'Read the clue' : 'Chart your flight'}</span>
    </div>
    <div className="dispatch">
      <section className="air-paper stack mail-note" aria-label="Night flight">
        <p className="note-text" key={title + page + plotting}>{text}</p>
        {prompt && <h2>{prompt}</h2>}
        <FlightVoice lines={spoken} id={['sky', leg, page, plotting, hint, missed, model].join('-')} />
        {page === 'flight' && <>
          {reading ? <Btn className="small" onPress={() => update({ hint: !hint })}>{hint ? 'Hide hint' : 'Show a hint'}</Btn>
            : <Btn className="small" aria-pressed={!!model} onPress={() => update({ model: !model })}>{model ? 'Hide counting' : 'Count with me'}</Btn>}
          {reading && <div ref={feedback} role="status" className="sky-help">{help}</div>}
        </>}
        {landed && <>
          <strong className="flight-sum">Light {route.target} <span>{route.sum}</span></strong>
          <Btn className="sun-btn" onPress={() => visit(leg === 'song' ? 'mist' : undefined)}>
            {leg === 'song' ? 'Find Mum' : leg === 'mist' ? 'Explore the island' : count === 3 ? 'See what changed' : 'Visit another friend'} <span aria-hidden>➜</span>
          </Btn>
          <Btn className="small replay-flight" onPress={() => { stopSpeaking(); setReplay(n => n + 1); }}>Replay flight</Btn>
        </>}
        {island && <Btn className="sun-btn" onPress={() => setSinging(true)}>Sing with Pip</Btn>}
        {island && <RippleLink onPress={onRipple} />}
        {island && <Btn className="small" onPress={() => visit(drafts.mist ? 'mist' : 'song')}>{drafts.song || drafts.mist ? 'Continue Pip’s flight' : 'Find Pip again'}</Btn>}
      </section>
      <div className="night-world">
        <NightSky key={leg + page + replay} leg={leg} finished={finished} landed={landed} island={island}
          light={page === 'flight' && plotting ? light : undefined} route={route} model={!!model}>
          {island && <div className="cove-places" aria-hidden onClick={e => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
            if (y < .56) visit(x < .33 ? 'arch' : x < .72 ? 'tree' : 'shell');
            else setSinging(true);
          }} />}
          {reading && <div role="group" className="sky-choices" aria-label={clue.ask}>
            {clue.signs.map(sign => <SkyChoice key={sign} sign={sign} pictures={pictures} onPress={() => choose(sign)} />)}
          </div>}
          {page === 'flight' && plotting && <NumberRail light={light} from={clue.from} move={move} />}
        </NightSky>
        {island && <div className="friends" role="group" aria-label="Island friends">
          {stops.map(id => <Btn key={id} onPress={() => visit(id)}>
            <Animal id={id} />
            <span>{friends[id]}<small>{drafts[id] ? 'Continue' : finished.includes(id) ? '★ Fly again' : landmarks[id]}</small></span>
          </Btn>)}
        </div>}
        {page === 'flight' && plotting && <div className="flight-tools">
          <div role="status" className="sky-help" ref={feedback}>
            {help && <p>{help}</p>}
            {model && <p>{route.model}</p>}
          </div>
          <div role="group" className="counter" aria-label="Choose a light">
            <Btn aria-label="Back one light" isDisabled={light === 0} onPress={() => move(light - 1)}>−</Btn>
            <strong aria-live="polite">Light {light}</strong>
            <Btn aria-label="Forward one light" isDisabled={light === 10} onPress={() => move(light + 1)}>+</Btn>
          </div>
          <Btn className="sun-btn" onPress={fly}>Fly to light {light} <span aria-hidden>➜</span></Btn>
        </div>}
      </div>
    </div>
    <div className="row flight-exits">
      <Btn className="small" onPress={onMail}>← Fly the mail</Btn>
      {page === 'flight' && plotting && <Btn className="small" onPress={() => update({ plotting: false })}>Read clue again</Btn>}
      {!island && finished.includes('mist') && (!landed || leg === 'song') &&
        <Btn className="small" onPress={() => visit()}>Back to Whalesong Island</Btn>}
    </div>
    {island && finished.includes('mist') && <SeaVisitors shore="whalesong"/>}
  </main>;
}
