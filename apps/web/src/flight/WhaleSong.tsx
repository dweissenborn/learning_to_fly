import { useEffect, useRef, useState } from 'react';
import { useBookmarkState } from '../Bookmark';
import { sfx, stopSpeaking } from '../media';
import { Btn } from '../ui';
import { FlightVoice } from './FlightVoice';
import { Animal, IslandView } from './NightSky';
import { type Leg, stops } from './starChart';
import calf from './calf.webp';

export type Singer = 'pip' | 'mum' | typeof stops[number];
export const choir = {
  mum: { name: 'Mum', x: 516, y: 345, pitch: 262 },
  pip: { name: 'Pip', x: 630, y: 413, pitch: 523 },
  arch: { name: 'Otter', x: 171, y: 206, pitch: 330 },
  tree: { name: 'Moth', x: 524, y: 185, pitch: 392 },
  shell: { name: 'Puffin', x: 870, y: 203, pitch: 659 },
};

function SingerIcon({ id }: { id: Singer }) {
  return id === 'pip' || id === 'mum' ? <img src={calf} alt="" data-whale={id} /> : <Animal id={id} />;
}

function Echo({ voice }: { voice: Singer }) {
  const { x, y } = choir[voice];
  return <svg className="land song-echo" viewBox="0 0 1000 562.5" aria-hidden>
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <ellipse cy="23" rx="80" ry="19" fill="none" stroke="#fff5a7" strokeWidth="5" />
      {[-1, 1].map(sign => <g key={sign} transform={'scale(' + sign + ' 1)'}>
        <path className="water-jet" d="M0,0 Q31,-145 117,-55" stroke="#ceffff" strokeWidth="7" strokeLinecap="round" fill="none" />
        {[1,2,3,4].map(n => <circle key={n} cx={n*20} cy={-80-n*7} r={7-n*.5} fill="#d4ffff" />)}
      </g>)}
      <path fill="#ffe578" stroke="#57324e" strokeWidth="3" d="M-4 -55v-70l40 9v21l-31 -8v48c0 25 -42 28 -42 7q0 -16 33 -7" />
    </g>
  </svg>;
}

// A pattern he writes himself. The two whales are always ready. Each visit adds one voice.
export function WhaleSong({ finished, onExit }: { finished: Leg[]; onExit: () => void }) {
  const [notes, setNotes] = useBookmarkState<Singer[]>('tune', []);
  const [beat, setBeat] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const focus = (selector: string) => requestAnimationFrame(() => stage.current?.querySelector<HTMLButtonElement>(selector)?.focus());
  const singers: Singer[] = ['mum', 'pip', ...stops.filter(id => finished.includes(id))];
  const current = notes[beat];
  useEffect(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, []);
  useEffect(() => {
    if (!playing) return;
    if (!current) { setPlaying(false); setBeat(-1); return; }
    sfx.song(choir[current].pitch);
    const timer = window.setTimeout(() => setBeat(i => i + 1), 720);
    return () => clearTimeout(timer);
  }, [beat, playing, current]);

  function add(id: Singer) {
    if (playing || notes.length === 8 || !singers.includes(id)) return;
    if (notes.length === 7) focus('.song-controls .sun-btn');
    stopSpeaking(); sfx.song(choir[id].pitch);
    setNotes([...notes, id]); setBeat(notes.length);
  }
  const prompt = notes.length === 8 ? 'Your song is ready!' : 'Pick an animal for each beat.';
  const tip = notes.length === 8 ? 'Take off the last beat to try a new ending.' : 'Try a pattern. Mum, Pip, Mum, Pip. Or make your own!';
  return <main className="mail-run night-run">
    <div className="row mail-head">
      <h1 tabIndex={-1} ref={heading}>Sing with Pip</h1>
      <span className="spacer" /><span className="stamp-count">{notes.length} of 8 beats</span>
    </div>
    <div className="dispatch">
      <section className="air-paper stack mail-note" aria-label="My song">
        <h2>{prompt}</h2>
        <p>{tip}</p>
        <FlightVoice lines={[prompt, tip, ...singers.map(id => choir[id].name)]} id="sing-with-pip" />
        <Btn className="small" onPress={onExit}>← Back to Whalesong Island</Btn>
      </section>
      <div className="night-world song-world" ref={stage}>
        <IslandView finished={finished}>
          {current && <Echo key={beat} voice={current} />}
          <div className="cove-places" aria-hidden onClick={e => {
            const box = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
            add(y < .54 ? x < .33 ? 'arch' : x < .72 ? 'tree' : 'shell' : x < .585 ? 'mum' : 'pip');
          }} />
        </IslandView>
        <ol className="beats" aria-label="My beats">
          {Array.from({ length: 8 }, (_,i) =>
            <li key={i} aria-current={i === beat ? 'step' : undefined} aria-label={notes[i] ? choir[notes[i]].name : 'Empty'}>
              {notes[i] ? <SingerIcon id={notes[i]} /> : i+1}
            </li>)}
        </ol>
        <div className="song-controls">
          <Btn className="sun-btn small" isDisabled={!notes.length} onPress={() => {
            stopSpeaking(); setBeat(playing ? -1 : 0); setPlaying(!playing);
            if (!playing) stage.current?.querySelector('.night-frame')?.scrollIntoView({ block: 'nearest' });
          }}>{playing ? 'Stop song' : 'Play my song'}</Btn>
          <Btn className="small" isDisabled={playing || !notes.length} onPress={() => {
            if (notes.length === 1) focus('.singers button');
            setBeat(-1); setNotes(notes.slice(0, -1));
          }}>Undo last beat</Btn>
        </div>
        <div className="singers" role="group" aria-label="My band">
          {singers.map(id => <Btn key={id} isDisabled={playing || notes.length === 8} onPress={() => add(id)}>
            <SingerIcon id={id} />
            {choir[id].name}
          </Btn>)}
        </div>
        <div className="beat-caption" role="status">{current ? 'Beat ' + (beat + 1) + ' · ' + choir[current].name : singers.length < 5 ? 'Help friends to add their voices.' : 'All five voices can sing together.'}</div>
      </div>
    </div>
  </main>;
}
