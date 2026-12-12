import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ModuleManifest } from '../host';
import { canSpeak, sfx, speak, stopSpeaking, useReading } from '../media';
import { Btn } from '../ui';
import { FlightVoice } from './FlightVoice';
import { FlagVisitors, StampLink } from './replies/Visitors';
import { PixelStage } from './PixelStage';
import { drawFlag } from './flagArt';
import { useFlags, useReefMail, type FlagBook, type Memories } from './flagBook';
import { changeFlag, flagHint, groups, labels, parade, parades, places, request,
  type FlagTrail, type Parade, type Place } from './flagPlay';
import './flags.css';

type Props = { source?: ModuleManifest['reefMail']; whale: boolean; onExit: () => void };

export function LittleFlag({ source, ...props }: Props) {
  const { book, save, saveFailed } = useFlags();
  const memory = useReefMail(source);
  return <main className="ripple flags">
    {saveFailed && <p role="alert">Keep the game open. Ask a grown-up for help saving these flags.</p>}
    {book && memory && <ParadeGame {...props} memory={memory} book={book} save={save}/>}
  </main>;
}

function Performance({ id }: { id:Parade }) {
  return <PixelStage scene={id} still label=""
    draw={(p,t,c) => drawFlag(p,{step:'parade',flags:parades[id].flags},{},t,c)}/>;
}
const leadIn = (mem:Memories) => [
  mem.raft ? 'A shrimp rides a shell raft. Mari’s map is rolled up on deck!' : 'A shrimp sails in a shell. Mari’s map is tucked inside!',
  mem.stamp === 'hand' ? 'A stamp you left holds down a flap.'
    : mem.stamp === 'post' ? 'A stamp you sent marks this page in Mari’s tide book.' : '',
].filter(Boolean);
const tracks = (mem:Memories) => mem.sketch === 0 ? 'Your dots curl into a wave. Up goes Mari’s little boat!'
  : mem.sketch === 1 ? 'Mari taps your seven beats on her hat. Seven dots light up!'
  : 'Speck steps sideways. Seven dots lead to a parade!';
const requests = [
  { from:'Shrimp crew', line:request.raft },
  { from:'Speck', line:request.crab },
];

function ParadeGame({ book,memory,save,whale,onExit }: Omit<Props,'source'> & {
  book:FlagBook; memory:Memories; save:(t:FlagTrail)=>void;
}) {
  const [album, setAlbum] = useState<'list' | Parade>();
  const [take, setTake] = useState(0);
  const [note, setNote] = useState<'letter'|'train'>();
  const [turn, setTurn] = useState<'moved' | 'full'>();
  const full = turn==='full';
  const title = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const viewing = album && album !== 'list' ? album : undefined;
  // Reading the old map again or watching a past parade is a detour.
  // The current flags stay exactly where the player left them.
  const trail:FlagTrail = viewing ? { step:'parade',flags:parades[viewing].flags }
    : note ? { step:'letter',flags:[],train:note==='train' } : book.trail;
  const { step, flags, count, train } = trail;
  const reading = step==='letter', playing = step==='flags';
  const end = step==='parade' ? parade(flags) : undefined;
  const heading = end ? parades[end].title : reading ? 'Mari’s map' : 'The flag parade';
  const invite = leadIn(memory);
  const words = reading ? [...invite,request.pool,request.ticket] : end ? [parades[end].result] : [tracks(memory)];
  if (end==='leaf' && memory.wave) words.push('Look for the berry in Speck’s sketchbook on Reef Island.');
  const lines = playing ? requests.map(r => r.from+' says, '+r.line) : [];
  const feedback = reading ? train ? request.train : request.ask
    : end ? groups(end).spoken : full ? 'Tap a flag to take it back. Then pick a new spot.' : flagHint(flags);
  const left = (5-flags.length)+(flags.length===4 ? ' flag left.' : ' flags left.');
  const question = playing ? request.task : request.ask;
  const example = 'Example. '+request.example;
  const yours = count ? 'Your turn. '+left : left;
  const responding = playing && !!(count || flags.length || turn);
  const key = ['island-flag',step,flags.join('/'),train,end,viewing,turn,count,note,memory.sketch,
    memory.stamp,memory.raft,memory.wave,train || full ? take : 0].join('-');
  const solo = (i:number) => 'crew-'+i+'-'+key;
  const read = useReading();
  const text = reading ? [...(train ? [feedback] : []),...words,request.ask,'Square hole.','Salt ring.']
    : end ? [...words,feedback] : [
      ...(count ? [example] : []),
      ...(responding ? [yours,feedback] : []), ...words,...lines,request.task,
      ...(!responding ? [left,feedback] : []),
    ];
  const speaking = read.key === key ? text[read.line] : lines.find((_,i)=>read.key===solo(i));

  useLayoutEffect(() => {
    title.current?.focus({preventScroll:true});
    window.scrollTo(0,0);
  },[step,album,note!==undefined]);
  useLayoutEffect(() => {
    if (speaking) Array.from(root.current?.querySelectorAll<HTMLElement>('[data-speaking="true"]') ?? [])
      .find(el=>el.getClientRects().length)?.scrollIntoView({block:'nearest'});
  }, [speaking]);
  useLayoutEffect(() => {
    const game = root.current?.querySelector<HTMLElement>('.flag-game');
    if (!game) return;
    // On a small screen the explanation may be taller than the play area.
    // After a tap, keep the next tap and its consequence together.
    const afterTap = document.activeElement?.closest('.flag-posts');
    if (count && document.activeElement?.matches('.flag-note button[aria-pressed]')) {
      root.current?.querySelector('.flag-example')?.scrollIntoView({block:'nearest'});
      root.current?.querySelector('.flag-jump')?.scrollIntoView({block:'nearest'});
      return;
    }
    if (end || train || playing && (flags.length || full || afterTap ||
        (getComputedStyle(game).position==='sticky' && innerHeight<=540))) {
      game.scrollIntoView({block:'nearest'});
      if (afterTap) document.activeElement?.scrollIntoView({block:'nearest'});
      if (title.current && document.activeElement===title.current && title.current.getBoundingClientRect().top<0) {
        (game.querySelector<HTMLButtonElement>('[aria-pressed=true]') ?? game.querySelector('button'))?.focus({preventScroll:true});
      }
    }
  }, [key,take,album]);
  useEffect(() => {
    if (!end || album==='list') return;
    const song = [330,392,440,523,659];
    const timers = song.map((pitch,i)=>window.setTimeout(()=>sfx.song(pitch),i*155));
    return () => timers.forEach(clearTimeout);
  },[end,take,album]);

  function open(next?:'list' | Parade) {
    stopSpeaking(); setTurn(undefined); setNote(undefined); setAlbum(next);
  }
  function flap(square:boolean) {
    stopSpeaking();
    if (square) {
      sfx.soft(); setTake(n=>n+1);
      if (note) setNote('train'); else save({ step:'letter',flags:[],train:true });
    } else {
      sfx.place();
      if (note) setNote(undefined); else save({ step:'flags', flags:[] });
    }
  }
  function toggle(place:Place) {
    stopSpeaking();
    const next = changeFlag(trail,place);
    setTurn(next===trail ? 'full' : 'moved');
    if (next===trail) { sfx.soft(); setTake(n=>n+1); return; }
    if (next.step!=='parade') sfx.tap(next.flags.length>flags.length);
    save(next);
  }
  const header=<div className="row pond-top">
    <h1>Little Flag Island</h1>
    <span className="spacer"/>
    {!!book.parades.length && !album && !note && <Btn className="small" onPress={()=>open('list')}>My parades · {book.parades.length}</Btn>}
    <Btn className="small" onPress={onExit} aria-label={'Back to '+(whale?'Paper Moon Island':'Fly the mail')}>
      <span aria-hidden>←</span> <span><span className="moon-back">Back to </span>{whale?'Paper Moon Island':'Fly the mail'}</span>
    </Btn>
  </div>;
  if (album==='list') return <>{header}
    <section className="pond-album stack">
      <div className="row"><h2 ref={title} tabIndex={-1}>My parades</h2>
        <Btn className="small primary" onPress={()=>open()}>Back to my flags</Btn></div>
      <p>Pick a parade. Your flags will stay where you put them.</p>
      <div className="pond-cards">
        {book.parades.map(id=><Btn key={id} className="pond-card" onPress={()=>open(id)}>
          <Performance id={id}/><strong>{parades[id].title}</strong>
        </Btn>)}
      </div>
    </section>
  </>;

  const label = reading ? invite.join(' ') : end ? words[0] :
    'Two rafts above three crabs. ' + (flags.length ? 'Flags on ' + flags.map(id=>labels[id]).join(', ') + '.' : 'Five flags to place.');
  return <>{header}
    <div className="pond-trip flag-trip" ref={root} data-step={step}>
      <section className="air-paper pond-letter stack flag-note" aria-label="Mari’s letter">
        <h2 ref={title} tabIndex={-1}>{heading}</h2>
        <p>{words.map((line,i)=><span key={line} data-speaking={line===speaking}>{i>0 && ' '}{line}</span>)}</p>
        {playing && <div className="pond-clues">
          {requests.map(({from,line},i)=>{
            const active=read.key===solo(i);
            const message=<><b>{from}</b> <span>{line}</span></>;
            return canSpeak ? <button key={from} type="button" data-speaking={speaking===lines[i]}
              aria-label={(active?'Stop reading ':'Read ')+from+'’s note. '+line}
              onClick={()=>active ? stopSpeaking() : void speak([lines[i]],solo(i))}>
              <span aria-hidden className="pond-speaker">{active?'⏹':'🔊'}</span>{message}
            </button> : <div key={from}>{message}</div>;
          })}
        </div>}
        {end && <strong className="pond-sum" data-speaking={speaking===feedback}>{groups(end).written.replace('= 5','=\u00a05')}</strong>}
        {!end && <strong className="flag-query" data-speaking={speaking===question}>{question}</strong>}
        <div className="row pond-tools">
          <FlightVoice lines={text} id={key} autoCount={count ? 3 : responding ? 2 : train ? 1 : undefined}/>
          {playing && <Btn className="small" aria-pressed={!!count} onPress={()=>{
            stopSpeaking(); setTurn(undefined); save({ ...trail,count:!count });
          }}>{count?'Hide counting':'Count with me'}</Btn>}
        </div>
        {count && <div className="flag-example" data-speaking={speaking===example}>
          <b>Example</b> {request.example}
          <div aria-hidden><span><i/><i/></span><i/><i/><i/></div>
          <strong>5 − 2 = 3</strong>
        </div>}
        {playing && <Btn className="small flag-jump" onPress={()=>{
          root.current?.querySelector<HTMLButtonElement>('.flag-posts button')?.focus({preventScroll:true});
          root.current?.querySelector('.flag-game')?.scrollIntoView({block:'nearest'});
        }}>Go to my flags <span aria-hidden>↓</span></Btn>}
      </section>
      <section className="pond-coast flag-game" aria-label="Little Flag Island">
        {!end && <strong className="flag-sign" data-speaking={speaking===question}>{question}</strong>}
        <div className="flag-stage">
          <PixelStage label={label} scene={key+'-'+take} draw={(p,t,c)=>drawFlag(p,trail,memory,t,c)}/>
          {reading && <div role="group" aria-label="Lift a flap" className="flag-flaps">
            {['Square hole','Salt ring'].map((name,i)=><Btn key={name} aria-pressed={!!train && i===0} onPress={()=>flap(i===0)}>
              <span data-speaking={speaking===name+'.'}>{name}</span></Btn>)}
          </div>}
          {playing && <div className="flag-posts" role="group" aria-label="Put down or take back a flag">
            {places.map(id=><Btn key={id} aria-label={labels[id]} aria-pressed={flags.includes(id)} onPress={()=>toggle(id)}/>)}
          </div>}
        </div>
        <div className="flag-reply" role="status">
          {playing && <strong data-speaking={speaking===yours}>{yours}</strong>}
          {(train || playing) && <span data-speaking={speaking===feedback}>{feedback}</span>}
        </div>
        {end && <StampLink place={end}/>}
      </section>
      <div className="row pond-tools flag-actions">
        {end && <Btn className="small" onPress={()=>{stopSpeaking(); setTake(n=>n+1);}}>Play parade again</Btn>}
        {viewing ? <>
          <Btn className="small" onPress={()=>open('list')}>My parades</Btn>
          <Btn className="small primary" onPress={()=>open()}>Back to my flags</Btn>
        </> : <>
          {end && <Btn className="small primary" onPress={()=>{stopSpeaking(); save({ step:'flags',flags });}}>Swap flags</Btn>}
          {!reading && <Btn className="small" onPress={()=>{stopSpeaking(); setTurn(undefined); setNote('letter');}}>Read the map again</Btn>}
          {note && <Btn className="small primary" onPress={()=>{stopSpeaking(); setNote(undefined);}}>Back to my flags</Btn>}
        </>}
      </div>
    </div>
    {end && <FlagVisitors parade={end}/>}
  </>;
}
