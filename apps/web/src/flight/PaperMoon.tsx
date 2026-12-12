import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sfx, stopSpeaking, useReading } from '../media';
import { Btn } from '../ui';
import { SealLink } from './SealRocks';
import { FlagLink } from './FlagLink';
import { FlightVoice } from './FlightVoice';
import { MoonVisitors, StampLink } from './replies/Visitors';
import { LoopStamp, MoonStage } from './MoonStage';
import { archOrder } from './moonArt';
import { useMoon, type MoonBook, type MoonTrail, type ShowId } from './moonBook';
import {
  moonArches, moonBridges, moonFeedback, moonOrigins, moonQuestion, moonText, moonWave, moonWaveLabel,
  type ArchId, type BridgeId,
} from './moonStory';
import './moon.css';

export type Origin = keyof typeof moonOrigins;

export function MoonLink({ onPress, map = false }: { onPress: () => void; map?: boolean }) {
  return <Btn className="moon-link" onPress={onPress}>
    <LoopStamp turn={map} />{map ? 'Turn the map' : 'Loop’s note'}
  </Btn>;
}

function showTrail(id: ShowId): MoonTrail {
  const [bridge, arch] = id.split('-') as [BridgeId,ArchId];
  const place = moonBridges[bridge].arches[arch]!;
  return { step: 'show', bridge, arch, group: place.hooks - place.filled };
}
function showName(id: ShowId) {
  const { bridge, arch } = showTrail(id);
  return moonBridges[bridge].name + ' · ' + moonArches[arch!] + ' arch';
}
type Props = {
  origin?: Origin; onExit: () => void;
  initialReplay?: { show:ShowId; wave:number };
  focusTrip?: 'seal' | 'flag'; onTrip: (trip:'seal' | 'flag', replay?:number)=>void;
};

export function PaperMoon(props: Props) {
  const { book, save, saveFailed } = useMoon();
  return <main className="ripple moon">
    {saveFailed && <p role="alert">Keep the game open. Ask a grown-up for help saving this bridge.</p>}
    {book && <Bridge {...props} book={book} save={save} />}
  </main>;
}

function Bridge({ book, save, onExit, origin, initialReplay, focusTrip, onTrip }: Props & { book: MoonBook; save: (next: MoonTrail) => void }) {
  const [album, setAlbum] = useState<'list' | ShowId | undefined>(
    initialReplay && book.shows.includes(initialReplay.show) ? initialReplay.show : undefined);
  const [previewWave, setPreviewWave] = useState(initialReplay?.wave || undefined);
  const [take, setTake] = useState(0);
  const [arrival, setArrival] = useState(!!origin);
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const viewing = album && album !== 'list' ? album : undefined;
  const trail = viewing ? { ...showTrail(viewing), wave: previewWave } : book.trail;
  const { bridge, step, arch, wet, group, count, wave } = trail;
  const stop = moonBridges[bridge], slot = arch && stop.arches[arch];
  const other = bridge === 'pond' ? 'sea' : 'pond';
  const choosing = step === 'arch', filling = step === 'fill', show = step === 'show';
  const goal = slot ? slot.hooks-slot.filled : 0;
  const tried = filling && group !== undefined;
  const result = show && slot ? slot.result : '';
  const question = choosing ? moonText.sign : filling && slot ? moonQuestion(slot) : moonText.encore;
  const correction = tried && group < goal ? moonFeedback('empty',goal-group)
    : tried && group > goal ? moonFeedback('extra',group-goal) : '';
  const help = wet ? moonText.wetHint : correction || (wave && slot ? moonWave(slot.encore,wave) : '');
  const title = choosing ? stop.name : moonArches[arch!] + ' arch · ' + stop.name;
  const arrivalText = arrival && origin && !album ? moonOrigins[origin] + ' ' + moonText.map : '';
  const note = choosing ? moonText.intro : filling ? 'One bat per hook. Each tap tries a new group.' : result;
  const model = count && filling ? moonText.countHint + ' ' + Array.from({length:goal},(_,i)=>i+1).join(', ') + '.' : '';
  const names = archOrder.map(id => moonArches[id] + ' · ' + (stop.arches[id] ? 'dry' : 'wet'));
  const choices = choosing ? names : Array.from({length:show ? goal : 8},(_,i)=>moonWaveLabel(i+1));
  const equation = slot && show ? slot.hooks + ' minus ' + slot.filled + ' equals ' + goal + '.' : '';
  // Put the consequence of a tap and requested help before the list of options.
  const noteLines = note.split(/(?<=[.!?]) /);
  const lines = [arrivalText, help, model, title, ...noteLines, equation, question, ...choices].filter(Boolean);
  const key = ['loop',bridge,step,arch,wet,group,count,wave,album].join('-');
  const speech = useReading();
  const speaking = speech.key === key ? lines[speech.line] : undefined;

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0,0);
  }, [bridge, step, arch, album]);

  useLayoutEffect(() => {
    if (!speaking) return;
    const line = stage.current?.querySelector<HTMLElement>('[data-speaking="true"]');
    line?.scrollIntoView({ block:'nearest' });
  }, [speaking]);

  // Keep an attempted group and the answer controls together, even when
  // a short display cannot hold the entire letter and picture at once.
  useLayoutEffect(() => {
    if (!help && !model) return;
    const root = stage.current;
    const feedback = root?.querySelector<HTMLElement>('.moon-reply');
    const play = root?.querySelector<HTMLElement>('.moon-play');
    if (!feedback || !play) return;
    const stacked = getComputedStyle(play).position !== 'sticky';
    const onBoard = play.contains(document.activeElement);
    if (model && !onBoard && stacked) root?.querySelector('.moon-jump')?.scrollIntoView({ block:'nearest' });
    if (help) feedback.scrollIntoView({ block:'nearest' });
    if (onBoard || !stacked || innerHeight >= 780) play.scrollIntoView({ block:'nearest' });
    if (document.activeElement === heading.current && (wet || tried)) {
      play.scrollIntoView({ block:'nearest' });
      play.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
    }
  }, [help,model,album,tried,wet]);

  useLayoutEffect(() => {
    if (!show || album === 'list') return;
    const play = stage.current?.querySelector('.moon-play');
    play?.scrollIntoView({ block:'nearest' });
    if (heading.current && heading.current.getBoundingClientRect().bottom < 0)
      (play?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ?? play?.querySelector('button'))?.focus({ preventScroll:true });
  }, [show, take, album]);

  useEffect(() => {
    if (focusTrip) stage.current?.querySelector<HTMLButtonElement>('.' + focusTrip + '-link')?.focus();
  },[focusTrip]);

  function silence() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }
  useEffect(() => silence, []);
  function turn(next: MoonTrail) {
    stopSpeaking(); silence(); setArrival(false);
    save(next);
    if (next.step === 'show') sfx.finish();
    else if (step === 'arch' && next.step === 'fill') sfx.good();
    else if (next.wet || next.group) sfx.soft();
    else sfx.tap(true);
  }
  function choose(id: ArchId) {
    if (stop.arches[id]) turn({ bridge, step:'fill', arch:id });
    else turn({ bridge, step:'arch', wet:id });
  }
  function tryGroup(n: number) {
    if (n === goal) turn({ bridge, step:'show', arch, group:n });
    else turn({ ...trail, group:n });
  }
  function encore(n: number) {
    stopSpeaking(); silence(); setArrival(false);
    if (viewing) setPreviewWave(n);
    else save({ ...trail, wave:n });
    setTake(t=>t+1);
    timers.current = [330,392,440,523,659].slice(0,n).map((pitch,i) =>
      window.setTimeout(() => sfx.song(pitch),i*160));
  }
  function open(value?: 'list' | ShowId) {
    silence(); stopSpeaking(); setAlbum(value); setPreviewWave(undefined);
  }

  const back = <Btn className="small" onPress={onExit} aria-label={'Back to ' + (origin ? 'Ripple Island' : 'Fly the mail')}>
    <span aria-hidden>←</span> <span><span className="moon-back">Back to </span>{origin ? 'Ripple Island' : 'Fly the mail'}</span>
  </Btn>;
  const header = <div className="row pond-top">
    <h1>Paper Moon Island</h1>
    <span className="spacer" />
    {!!book.shows.length && !album && <Btn className="small" onPress={() => open('list')}>My shows · {book.shows.length}</Btn>}
    {back}
  </div>;
  if (album === 'list') return <>{header}
    <section className="pond-album stack">
      <div className="row"><h2 ref={heading} tabIndex={-1}>My shows</h2>
        <Btn className="small primary" onPress={() => open()}>Back to my bridge</Btn></div>
      <p>Pick a show. Loop will keep your place.</p>
      <div className="pond-cards">
        {book.shows.map(id => <Btn key={id} className="pond-card" onPress={() => open(id)}>
          <MoonStage trail={showTrail(id)} label="" still />
          <strong>{showName(id)}</strong>
        </Btn>)}
      </div>
    </section>
  </>;

  const description = choosing ? 'Loop flies over the three arches on ' + stop.name + '.'
    : show ? [result,help].join(' ') : [question, tried ? moonWaveLabel(group) + ' in your group.' : '',correction].filter(Boolean).join(' ');
  return <>{header}
    <div ref={stage} className="pond-trip moon-trip" data-step={step}>
      <section className="air-paper pond-letter stack moon-note" aria-label="Loop’s letter">
        <h2 ref={heading} tabIndex={-1} data-speaking={speaking === title}>{title}</h2>
        {arrivalText && <p className="moon-welcome" data-speaking={speaking === arrivalText}>
          <LoopStamp turn/>{arrivalText}
        </p>}
        <p>{noteLines.map((line,i) => <span key={line} data-speaking={speaking === line}>{i>0 && ' '}{line}</span>)}</p>
        {show && slot && <strong className="pond-sum" data-speaking={speaking === equation}>
          {slot.hooks} − {slot.filled} = {goal}
        </strong>}
        <div className="row pond-tools">
          <FlightVoice lines={lines} id={key}/>
          {filling && <Btn className="small" aria-pressed={!!count} onPress={() => turn({ ...trail, count: !count })}>
            {count ? 'Hide counting' : 'Count with me'}
          </Btn>}
          {wave && <Btn className="small" onPress={() => encore(wave)}>{moonText.replay}</Btn>}
        </div>
        {model && <p data-speaking={speaking === model}>{model}</p>}
        {model && <Btn className="small moon-jump" onPress={() => {
          const board = stage.current?.querySelector<HTMLElement>('.moon-play');
          board?.querySelector<HTMLButtonElement>('.moon-numbers button')?.focus({ preventScroll: true });
          board?.scrollIntoView({ block:'end' });
        }}>Go to the bats <span aria-hidden>↓</span></Btn>}
      </section>
      <div className="moon-reply" role="status">
        {help && <p data-speaking={speaking === help}>{help}</p>}
      </div>
      <section className="pond-coast moon-play" aria-label="Loop’s paper show">
        <strong className="moon-sign" data-speaking={speaking === question}>{question}</strong>
        <div className="moon-stage">
          <MoonStage trail={trail} label={description} take={take}/>
          {choosing && <div role="group" aria-label="Pick one arch" className="moon-arches">
            {archOrder.map((id,i) => <Btn key={id} aria-pressed={wet === id} onPress={() => choose(id)}>
              <span data-speaking={speaking === names[i]}>{moonArches[id]} <b>{stop.arches[id] ? 'dry' : 'wet'}</b></span>
            </Btn>)}
          </div>}
        </div>
        {!choosing && <div role="group" aria-label={show ? moonText.encore : 'How many more bats?'}
          className={'moon-numbers' + (show ? ' moon-waves' : '')}>
          {choices.map((label,i) => <Btn key={i} aria-label={show ? label : 'Try ' + label}
            data-speaking={speaking === label} aria-pressed={(show ? wave : group) === i+1}
            onPress={() => show ? encore(i+1) : tryGroup(i+1)}>
            <span>{i+1}{show && <span className="moon-unit">{label.slice(1)}</span>}</span>
          </Btn>)}
        </div>}
        {show && slot && <StampLink place={slot.encore}/>}
      </section>
      <div className="moon-actions stack">
        {show && slot?.encore==='splashes' && <FlagLink whale onPress={()=>onTrip('flag',viewing ? wave ?? 0 : undefined)}/>}
        {show && slot?.encore==='rings' && <SealLink send onPress={()=>onTrip('seal',viewing ? wave ?? 0 : undefined)}/>}
        {viewing ? <div className="row pond-tools">
          <Btn className="small" onPress={() => open('list')}>My shows</Btn>
          <Btn className="small primary" onPress={() => open()}>Back to my bridge</Btn>
        </div> : <div className="row pond-tools">
          {!choosing && <Btn className="small" onPress={() => turn({ bridge,step:'arch' })}>Choose another arch</Btn>}
          {filling && tried && <Btn className="small" onPress={() => turn({ bridge,step,arch,count })}>Take my bats down</Btn>}
          {!filling && <Btn className={'small' + (show?' primary':'')} onPress={() => turn({ bridge:other,step:'arch' })}>
            Visit {moonBridges[other].name}
          </Btn>}
        </div>}
      </div>
    </div>
    {show && slot && <MoonVisitors show={slot.encore} wave={wave??0} stop={silence}/>}
  </>;
}
