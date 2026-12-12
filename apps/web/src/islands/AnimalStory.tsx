import { useLayoutEffect, useRef, useState } from 'react';
import { useBookmarkRef } from '../Bookmark';
import { ISLANDS } from '../art';
import { useLeafParade } from '../flight/flagBook';
import { FlightVoice } from '../flight/FlightVoice';
import { NumberRail } from '../flight/NightFlight';
import { PathLights } from '../flight/NightSky';
import { routeOf } from '../flight/starChart';
import { sfx, stopSpeaking } from '../media';
import { Btn } from '../ui';
import { BonusGame } from '../arcade/Launch';
import { encounters } from './atlas';
import { Landscape, scenes } from './Landscape';
import { FieldSketches } from './FieldSketches';
import { ShoreSketches } from './ShoreSketches';
import { TrailSketches } from './TrailSketches';
import './islands.css';

type Book = {
  episode: 0 | 1;
  phase: 'read' | 'count' | 'choose' | 'result';
  at: number;
  sketches: number[];
  hint?: boolean;
  model?: boolean;
  missed?: boolean;
};

export function Invitation({ id, onPress }: { id: string; onPress: () => void }) {
  // Looking at an island must not create a blank board that would mask a backup.
  const book = useBookmarkRef<Book | undefined>('book', undefined).current;
  const { friend, call, episodes } = encounters[id];
  const name = friend.split(' ')[0];
  const label = !book ? 'Meet ' + friend : book.episode === 1 && book.phase === 'result' ? 'Visit ' + name : 'Continue with ' + name;
  return <Btn className="invitation" onPress={onPress}>
    <span><b>{label}</b><small>{book ? episodes[book.episode].title : call}</small></span>
    <span aria-hidden>➜</span>
  </Btn>;
}

function Sketch({ id, page, berry }: { id: string; page: number; berry?:boolean }) {
  const props = { id, berry, episode: Math.floor(page / 2), choice: page % 2 };
  const Art = id === 'home' || id === 'reef' || id === 'star' ? ShoreSketches
    : id === 'gull' || id === 'fossil' || id === 'rail' ? TrailSketches : FieldSketches;
  return <svg className="sketch" aria-hidden viewBox="0 0 400 240" strokeLinejoin="round" strokeLinecap="round">
    <Art {...props} />
  </svg>;
}

export function AnimalStory({ id, onExit }: { id: string; onExit: () => void }) {
  const { friend, place, episodes } = encounters[id];
  const saved = useBookmarkRef<Book>('book', { episode: 0, phase: 'read', at: episodes[0].start, sketches: [] });
  const [book, setBook] = useState(saved.current);
  const [browsing, browse] = useState<number>();
  const [take, replay] = useState(0);
  const { episode, phase, at, sketches, hint, model, missed } = book;
  const clue = episodes[episode];
  const route = routeOf({ from: clue.start, hops: clue.hops });
  const open = browsing !== undefined;
  const showing = open || phase === 'result';
  const page = browsing ?? sketches.at(-1) ?? 0;
  const hasLeaf = useLeafParade(id === 'reef');
  const berry = open && id === 'reef' && page === 0 && hasLeaf;
  const entry = episodes[Math.floor(page / 2)];
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const reading = phase === 'read';
  const counting = phase === 'count';
  const help = reading ? hint ? clue.hint : '' : missed
    ? 'You picked ' + at + '. Try a ' + (at < route.target ? 'bigger' : 'smaller') + ' number.' : '';
  const title = open ? 'My sketchbook' : clue.title;
  const result = entry.results[page % 2] + (berry ? ' A berry from the Leaf raft rides on Mari’s boat!' : '');
  const text = showing ? result : reading ? clue.clue : counting ? clue.why : route.sum;
  const prompt = showing ? '' : reading ? clue.ask : counting ? clue.task : 'What will you do?';
  const picks = showing || counting ? [] : reading ? clue.options : clue.choices;
  const lines = [showing ? entry.choices[page % 2] : '', text, prompt, ...picks, showing ? '' : help, !showing && model && counting ? route.model : ''].filter(Boolean);

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [phase, episode, open]);
  useLayoutEffect(() => {
    if (help || model) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [help, model]);

  function update(patch: Partial<Book>) {
    stopSpeaking();
    saved.current = { ...book, ...patch };
    setBook(saved.current);
  }
  function start(next: 0 | 1) {
    sfx.place();
    update({ episode: next, phase: 'read', at: episodes[next].start, hint: false, missed: false, model: false });
  }
  function pick(i: number) {
    if (reading) {
      if (i !== clue.correct) { sfx.soft(); update({ hint: true }); return; }
      sfx.good(); update({ phase: 'count', hint: false });
    } else {
      const n = episode * 2 + i;
      sfx.finish();
      update({ phase: 'result', sketches: [...sketches.filter(x => x !== n), n] });
    }
  }
  function move(n: number) {
    if (n === at) return;
    sfx.tap(n > at);
    update({ at: n, missed: false });
  }
  function check() {
    if (at !== route.target) { sfx.soft(); update({ missed: true }); return; }
    sfx.good(); update({ phase: 'choose', model: false, missed: false });
  }

  return <main className="wild-story stack">
    <div className="row mail-head">
      <h1 ref={heading} tabIndex={-1}>{title}</h1><span className="spacer" />
      <span className="stamp-count">{open ? ISLANDS[id].name : friend + ' · ' + (episode + 1) + ' of 2'}</span>
    </div>
    <div className="dispatch">
      <div className="wild-world">
        <div className="seascape" data-plot={counting && !open}>
          <img className="land" src={scenes[id]} alt={friend + ' · ' + place} />
          <Landscape id={id} />
          {showing ? <div className="field-note" key={page + '-' + take}><Sketch id={id} page={page} berry={berry} /></div> :
            counting && <>
              <PathLights steps={route.steps} light={at} model={!!model} />
              <NumberRail label="Your number" light={at} from={clue.start} move={move} />
            </>}
        </div>
      </div>
      <section className="air-paper stack mail-note" aria-label="Animal adventure">
        {showing && <h2>{entry.choices[page % 2]}</h2>}
        <p className={phase === 'choose' && !open ? 'sum' : 'note-text'} key={phase}>{text}</p>
        {prompt && <h2>{prompt}</h2>}
        <div className="row clue-tools">
          <FlightVoice lines={lines} id={['animal', id, episode, phase, hint, model, missed, browsing, berry].join('-')} />
          {showing && <Btn className="small replay-sketch" onPress={() => {
            replay(n => n + 1);
            heading.current?.scrollIntoView({ block: 'nearest' });
          }}>Play sketch again</Btn>}
          {!open && reading && <Btn className="small" aria-pressed={!!hint} onPress={() => update({ hint: !hint })}>{hint ? 'Hide hint' : 'Show a hint'}</Btn>}
          {!open && counting && <Btn className="small" aria-pressed={!!model} onPress={() => update({ model: !model })}>{model ? 'Hide counting' : 'Count with me'}</Btn>}
        </div>
        {!showing && <p ref={feedback} role="status" className="wild-help">{help}{help && model && ' '}{model && counting && route.model}</p>}
        {picks.length > 0 && <div className="story-picks" role="group" aria-label={prompt}>
          {picks.map((label,i) => <Btn key={label} onPress={() => pick(i)}>{label}</Btn>)}
        </div>}
        {counting && !open && <>
          <div role="group" className="counter" aria-label="Choose a number">
            <Btn aria-label="One less" isDisabled={at === 0} onPress={() => move(at - 1)}>−</Btn>
            <strong aria-live="polite">{at}</strong>
            <Btn aria-label="One more" isDisabled={at === 10} onPress={() => move(at + 1)}>+</Btn>
          </div>
          <Btn className="sun-btn" onPress={check}>Choose {at} <span aria-hidden>➜</span></Btn>
        </>}
        {open ? <Btn className="sun-btn" onPress={() => browse(undefined)}>Back to the story</Btn> : showing && <>
          {episode === 0 ? <Btn className="sun-btn" onPress={() => start(1)}>Next clue <span aria-hidden>➜</span></Btn>
            : <Btn className="sun-btn" onPress={onExit}>Back to {ISLANDS[id].name}</Btn>}
          <BonusGame id={id} page={page} />
          <Btn className="small" onPress={() => update({ phase: 'choose' })}>Try the other ending</Btn>
          {episode === 1 && <Btn className="small" onPress={() => start(0)}>Play again</Btn>}
        </>}
      </section>
    </div>
    {open && <div className="album" role="group" aria-label="My sketches">
      {sketches.map(n => <Btn key={n} aria-pressed={n === page} onPress={() => browse(n)}>
        <Sketch id={id} page={n} />{episodes[Math.floor(n/2)].choices[n%2]}
      </Btn>)}
    </div>}
    {!open && <div className="row flight-exits">
      {(!showing || episode === 0) && <Btn className="small" onPress={onExit}><span aria-hidden>←</span> Back to {ISLANDS[id].name}</Btn>}
      {counting && <Btn className="small" onPress={() => update({ phase: 'read', missed: false, model: false })}>Read clue again</Btn>}
      {!!sketches.length && <Btn className="small" onPress={() => browse(sketches.at(-1))}>My sketchbook · {sketches.length}</Btn>}
    </div>}
  </main>;
}
