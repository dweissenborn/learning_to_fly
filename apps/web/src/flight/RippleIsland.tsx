import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useBookmarkRef } from '../Bookmark';
import { canSpeak, sfx, speak, stopSpeaking, useReading } from '../media';
import { Btn } from '../ui';
import { FlightVoice } from './FlightVoice';
import { SeaVisitors, StampLink } from './replies/Visitors';
import { MoonLink, type Origin } from './PaperMoon';
import { moonOrigins, moonText } from './moonStory';
import { choir, type Singer } from './WhaleSong';
import { DotIcon } from './RippleArt';
import { RipplePond } from './RipplePond';
import { useRipple, type RippleBook, type RippleTrail, type SceneId } from './rippleBook';
import { boatName, rippleLetters, shores, type LetterId, type Shore } from './rippleStory';
import { crossing, land, readBoat, replies } from './ripplePlay';
import './ripple.css';

const places: Shore[] = ['reeds', 'cave'];
const dotSong: Singer[] = ['pip', 'arch', 'tree', 'pip', 'shell', 'tree', 'arch', 'mum'];

export function RippleLink({ onPress }: { onPress: () => void }) {
  return <Btn className="ripple-link" onPress={onPress}>
    <DotIcon/>Ripple Island<span aria-hidden>➜</span>
  </Btn>;
}

type Props = {
  onExit: () => void; back: string; pictures: boolean; initialScene?: SceneId;
  focusMap: boolean; onMoon: (origin: Origin, scene?: SceneId) => void;
};

export function RippleIsland(props: Props) {
  const { book, save, saveFailed } = useRipple();
  const [focusMap] = useState(props.focusMap);
  return <main className="ripple">
    {saveFailed && <p role="alert">Keep the game open. Ask a grown-up for help saving this trip.</p>}
    {book && <Trip {...props} focusMap={focusMap} book={book} save={save} />}
  </main>;
}

function Trip({ onExit, back, pictures, book, save, onMoon, initialScene, focusMap }: Props & { book: RippleBook; save: (t: RippleTrail) => void }) {
  // Reading a melody is read-only. The new discoveries use their own board.
  const stored = useBookmarkRef<Singer[]>('tune', []).current;
  const ownSong = Array.isArray(stored) && stored.length === 8 && stored.every(n => typeof n === 'string' && Object.hasOwn(choir,n));
  const notes = ownSong ? stored : dotSong;
  const [beat, setBeat] = useState(-1);
  const [replay, setReplay] = useState(0);
  const [album, setAlbum] = useState<'list' | SceneId | undefined>(
    initialScene && book.scenes.includes(initialScene) ? initialScene : undefined);
  const map = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const help = useRef<HTMLDivElement>(null);
  const coast = useRef<HTMLDivElement>(null);
  const trip = useRef<HTMLDivElement>(null);
  const { scenes } = book;
  const viewing = album && album !== 'list' ? album : undefined;
  let trail = book.trail;
  if (viewing) {
    const [letter, shore] = viewing.split('-') as [LetterId, Shore];
    trail = { letter, shore, step: 'arrive', pad: shores[shore].pad };
  }
  const { letter, step, pad, hint, shore, pick, count, missed } = trail;
  const note = rippleLetters[letter];
  const reading = step === 'read', deciding = step === 'route', hopping = step === 'hop', arrived = step === 'arrive';
  const origin = arrived && letter === 'duet' ? (shore === 'cave' ? 'tail' : 'spout') : undefined;
  const path = shore && crossing(arrived ? trail.jumpedFrom ?? note.from : pad, shore);
  const opened = replies(scenes);
  const player = beat >= 0 ? notes[beat] : undefined;

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0,0);
  }, [step, letter, shore, album]);

  useEffect(() => {
    if (focusMap) map.current?.querySelector<HTMLButtonElement>('.moon-link')?.focus();
  }, [focusMap]);

  useLayoutEffect(() => {
    if (album || !help.current || !coast.current || !((reading && hint) || (hopping && (missed || count)))) return;
    // Show the help and the next action together. On a short screen the
    // targets take priority after a move, the hint when explicitly requested.
    const targets = coast.current.querySelector<HTMLElement>(reading ? '.paper-boats' : '.pad-row');
    const active = document.activeElement;
    const usedBoard = active && targets?.contains(active);
    help.current.scrollIntoView({ block: 'nearest' });
    if (usedBoard) active.scrollIntoView({ block: 'nearest' });
  }, [reading, hopping, hint, missed, count, pick, pad, album]);

  useEffect(() => {
    if (!player) return;
    sfx.song(choir[player].pitch);
    const timer = window.setTimeout(() => setBeat(beat === 7 ? -1 : beat+1), 530);
    return () => clearTimeout(timer);
  }, [player, beat]);

  function stop() { stopSpeaking(); setBeat(-1); }
  function open(next?: 'list' | SceneId) {
    stop(); setAlbum(next);
  }
  function move(next: RippleTrail) {
    stop();
    save(next);
    if (next.step === 'arrive') sfx.finish();
    else if (next.step === 'route' && reading) sfx.good();
    else if (next.step === 'hop' && next.pad !== pad) sfx.song(262 + next.pad*44);
    else sfx.tap(next.step === 'hop');
  }
  function visit(to: Shore) {
    move({ letter, step: 'hop', shore: to, pad });
  }
  function start(id: LetterId) {
    move({ letter: id, step: 'read', pad: rippleLetters[id].from });
  }
  const prompt = reading ? note.intro : deciding ? note.evidence : hopping && shore && path
    ? 'Dot is on pad ' + pad + '. ' + shores[shore].name + ' is ' + path.words + '.'
    : shore ? note.results[shore] : '';
  const instruction = deciding ? 'Dot meets the boat on pad ' + pad + '. ' + note.ask
    : hopping && path ? 'Tap a pad to the ' + path.direction + '.' : '';
  const hintText = reading && hint ? note.hint : hopping && count && path
    ? 'Start on ' + pad + '. Count ' + path.direction + '. ' + path.steps.join(', ') + '.'
    : '';
  const other = reading && pick !== undefined && note.clues.find(({ detail }) =>
    note.boats[pick][detail] !== note.boats[note.answer][detail]);
  const feedback = other ? 'One clue fits. Check ' + other.from + '’s note.'
    : hopping && missed ? 'Dot landed on ' + pad + '. Count from here.' : '';
  const clues = note.clues.map(c => c.from + ' says, ' + c.text);
  const lines = [feedback, hintText, hopping && count && path ? path.spoken : '',
    prompt, ...(reading ? clues : []), instruction,
    ...(reading ? note.boats.map(boatName) : deciding ? places.map(id => shores[id].name + ', ' + crossing(pad,id).words) : []),
    arrived && !viewing && path ? path.spoken : '',
    origin ? moonOrigins[origin] + ' ' + moonText.map : ''].filter(Boolean);
  const title = reading ? note.title : deciding ? 'Where to hop?' : shore ? shores[shore].name : note.title;
  const voiceId = ['pond',letter,step,shore,pad,hint,count,pick,album].join('-');
  const voice = useReading();
  const solo = (i: number) => voiceId + '-note-' + i;
  const speaking = voice.key === voiceId ? lines[voice.line] : clues.find((_,i) => voice.key === solo(i));
  useLayoutEffect(() => {
    if (!speaking) return;
    const line = trip.current?.querySelector<HTMLElement>('[data-speaking="true"]');
    const item = line?.closest('.paper-boats,.pond-destinations') ?? line;
    item?.scrollIntoView({ block: 'nearest' });
  }, [speaking]);
  const header = <div className="row pond-top">
    <h1>Ripple Island</h1>
    <span className="spacer" />
    {album !== 'list' && arrived && shore && <StampLink place={shore}/>}
    {!!scenes.length && !album && <Btn className="small" onPress={() => open('list')}>My scenes · {scenes.length}</Btn>}
    <Btn className="small" onPress={onExit}><span aria-hidden>←</span> Back to {back}</Btn>
  </div>;

  if (album === 'list') return <>{header}
    <section className="pond-album stack">
      <div className="row"><h2 tabIndex={-1} ref={heading}>My scenes</h2>
        <Btn className="small primary" onPress={() => open()}>Back to my trip</Btn></div>
      <p>Pick a scene to play it again. Dot will keep your place.</p>
      <div className="pond-cards">
        {scenes.map(id => {
          const [key, stop] = id.split('-') as [LetterId,Shore];
          return <Btn key={id} className="pond-card" onPress={() => open(id)}>
            <span aria-hidden data-shore={stop} />
            <b>{rippleLetters[key].title}</b>{shores[stop].name}
          </Btn>;
        })}
      </div>
    </section>
  </>;

  return <>{header}
    <div className="pond-trip" ref={trip} data-step={step}>
      <section className="air-paper pond-letter stack" aria-label="A letter for Dot">
        <h2 tabIndex={-1} ref={heading}>{title}</h2>
        <p data-speaking={speaking === prompt}>{prompt}</p>
        {reading && <div className="pond-clues">
          {note.clues.map((c,i) => {
            const active = voice.key === solo(i);
            const line = <><b>{c.from}</b> <span>{c.text}</span></>;
            return canSpeak ? <button key={c.from} type="button" data-speaking={speaking === clues[i]}
              aria-label={(active ? 'Stop reading ' : 'Read ') + c.from + '’s note. ' + c.text}
              onClick={() => active ? stopSpeaking() : void speak([clues[i]],solo(i))}>
              <span className="pond-speaker" aria-hidden>{active ? '⏹' : '🔊'}</span>
              {line}
            </button> : <div key={c.from}>{line}</div>;
          })}
        </div>}
        {instruction && <p className="pond-ask">{instruction}</p>}
        {arrived && !viewing && path && <strong className="pond-sum">{path.sum}</strong>}
        <div className="row pond-tools">
          <FlightVoice lines={lines} id={voiceId} />
          {reading && <Btn className="small" aria-pressed={!!hint} onPress={() => move({ ...trail, hint: !hint })}>
            {hint ? 'Hide hint' : 'Show a hint'}
          </Btn>}
          {hopping && <Btn className="small" aria-pressed={!!count} onPress={() => move({ ...trail, count: !count })}>
            {count ? 'Hide counting' : 'Count with me'}
          </Btn>}
        </div>
        <div ref={help} role="status" className="pond-help">
          {feedback && <p data-speaking={speaking === feedback}>{feedback}</p>}
          {hintText && <p data-speaking={speaking === hintText}>{hintText}</p>}
          {hopping && count && path && <strong>{path.sum}</strong>}
          {((hopping && (missed || count)) || (reading && hint)) &&
            <Btn className="small pond-jump" onPress={() => {
              const group = coast.current?.querySelector<HTMLElement>(hopping ? '.pad-row' : '.paper-boats');
              group?.querySelector<HTMLButtonElement>(hopping ? '[aria-current]' : '.skiff')?.focus({ preventScroll: true });
              group?.scrollIntoView({ block: 'end' });
            }}>{hopping ? 'Go to the pads' : 'Go to the boats'} <span aria-hidden>↓</span></Btn>}
        </div>
        {deciding && <Btn className="small" onPress={() => start(letter)}>Read the clues again</Btn>}
        {hopping && <Btn className="small" onPress={() => move({ step:'route', letter, pad:note.from })}>Choose another route</Btn>}
        {arrived && !viewing && shore && <Btn className="primary" onPress={() => visit(shore === 'reeds' ? 'cave' : 'reeds')}>
          {shore === 'reeds' ? 'Hop to Echo cave' : 'Hop to the reed band'}
        </Btn>}
        {viewing && <div className="row pond-tools">
          <Btn className="small" onPress={() => open('list')}>My scenes</Btn>
          <Btn className="small primary" onPress={() => open()}>Back to my trip</Btn>
        </div>}
        {origin && <div className="pond-map" ref={map}>
          <p>{moonOrigins[origin]} {moonText.map}</p>
          <MoonLink map onPress={() => { stop(); onMoon(origin,viewing); }} />
        </div>}
      </section>
      <div ref={coast} className="pond-coast">
        {hopping && shore && path && <div className="pond-guide" aria-hidden>
          {shores[shore].name} · {path.steps.length} {path.steps.length === 1 ? 'pad' : 'pads'} {path.direction} {path.arrow}
          {count && <strong>{path.sum}</strong>}
        </div>}
        <RipplePond key={replay} trail={trail} scenes={scenes} pictures={pictures} beat={beat} speaking={speaking}
          choose={i => move(readBoat(trail,i))} hop={n => move(land(trail,n))} />
        {deciding && <div role="group" aria-label="Choose Dot’s route" className="pond-destinations">
          {places.map(id => {
            const route = crossing(pad,id);
            return <Btn key={id} onPress={() => visit(id)} className="pond-place"
              data-speaking={speaking === shores[id].name + ', ' + route.words}>
              <strong>{shores[id].name}</strong>
              <span>{route.words} <b aria-hidden>{route.arrow}</b></span>
            </Btn>;
          })}
        </div>}
        {arrived && <div className="pond-concert">
          <Btn className="small" onPress={() => { stop(); if (!player) { setBeat(0); setReplay(n => n+1); } }}>
            {player ? 'Stop song' : ownSong ? 'Play my Whalesong tune' : 'Play Dot’s tune'}
          </Btn>
          <div className="pond-notes" role="img" aria-label={notes.map(id => choir[id].name).join(', ')}>
            {notes.map((id,i) => <span key={i} data-on={i === beat} style={{ height: 9 + choir[id].pitch / 32 }} />)}
          </div>
        </div>}
      </div>
    </div>
    {arrived && shore && <SeaVisitors shore={shore} stop={stop}/>}
    {arrived && !viewing && <section className="pond-replies" aria-label="Island letters">
      <h2>More letters</h2>
      {opened.map(id => <Btn key={id} className="small" onPress={() => start(id)}>
        <span aria-hidden>✉</span> {rippleLetters[id].title}
      </Btn>)}
    </section>}
  </>;
}
