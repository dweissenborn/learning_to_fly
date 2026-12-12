import { useLayoutEffect, useRef, useState } from 'react';
import { useSettings } from '../db';
import { canSpeak, sfx, speak, stopSpeaking, useReading } from '../media';
import { Btn } from '../ui';
import { FlightVoice } from './FlightVoice';
import { PixelStage } from './PixelStage';
import { islandBook } from './islandBook';
import { drawSeal, drawSkip } from './sealArt';
import { sealAct, sealLines, sealNotes, type Crew, type Mark, type NoteId } from './sealStory';
import { finished, opened, requested, sealAlbum, sealKey, sealRows,
  type Row, type SealAct, type SealBook, type SealTrail, type Ticket } from './sealSave';
import { type Writer, invited, islands, showName } from './replies/letters';
import { LetterButton } from './replies/PostOffice';
import './seal.css';

const { useBook, recover:recoverSeal } = islandBook(sealKey,sealAlbum);
export { recoverSeal };

export function SealLink({ onPress,send=false }: { onPress:()=>void; send?:boolean }) {
  const stamp=useRef<HTMLCanvasElement>(null);
  useLayoutEffect(()=>{
    const pen=stamp.current?.getContext('2d');
    if (pen) drawSkip(pen);
  },[]);
  return <Btn className="seal-link" onPress={onPress}>
    <canvas aria-hidden width="24" height="24" ref={stamp}/>{send?sealLines.send:sealLines.note}
  </Btn>;
}

type Props = { sent?:boolean; backLabel?:string; onExit:()=>void; onMail?:()=>void; page?:Writer|'list'; wanted?:Writer; focus?:boolean;
  onPage:(page?:Writer|'list')=>void; onLetter:(writer:Writer,replay?:Writer)=>void };

export function SealRocks(props:Props) {
  const {book,save,saveFailed}=useBook();
  return <main className="ripple seals">
    {saveFailed && <p role="alert">Keep the game open. Ask a grown-up for help saving this show.</p>}
    {book && <Theatre {...props} book={book} save={save}/>}
  </main>;
}

const groups:Record<Crew,string>={seals:'Seals',gulls:'Gulls'};
const marks:Record<Mark,string>={sun:'Suns',star:'Stars'};
const nextLetter:Record<NoteId,NoteId>={seals:'gulls',gulls:'twins',twins:'swap',swap:'seals'};
const other=(crew:Crew)=>crew==='seals'?'gulls':'seals';

function Fraction({part,whole}:{part:number; whole:number}) {
  return <span className="seal-fraction" aria-hidden><span>{part}</span><span>{whole}</span></span>;
}

function Theatre({book,save,sent,backLabel,onExit,onMail,page,focus,wanted,onPage,onLetter}: Props & { book:SealBook; save:(t:SealTrail)=>void }) {
  const [album,setAlbum]=useState<'list'|SealAct|undefined>(()=>
    page==='list' ? page : book.acts.find(a=>invited(a)===page));
  const [take,setTake]=useState(0);
  const root=useRef<HTMLDivElement>(null);
  const title=useRef<HTMLHeadingElement>(null);
  const settings=useSettings();
  const read=useReading();
  const viewing=album && album!=='list' ? album : undefined;
  const trail:SealTrail=viewing ?? book.trail;
  const {crew,letter,row,mark,ticket,model,help}=trail;
  const copy=viewing ? viewing.sent : sent || trail.sent;
  const act=viewing ?? finished(trail);
  const ending=act && sealAct(act.crew,act.mark);
  const author=act && invited(act);
  const goal=wanted && islands[wanted].act;
  const matched=goal && goal.crew===crew && requested(trail)===goal.mark;
  const prompt=wanted && !album && !matched && !book.acts.some(a=>invited(a)===wanted);
  const target=useRef<HTMLButtonElement>(null);
  const [returning,setReturning]=useState(false);
  const message=sealNotes[letter];
  const {windows,tickets}=sealRows[row];
  const open=opened(trail);
  const count=!!mark && mark===requested(trail);
  const step=ending?'show':!crew?'pick':count?'count':'read';
  const phase=[step,crew,letter,row,album==='list',!!viewing].join('-');
  const scene=[phase,open,copy,take].join('-');
  const id=['seal',scene,mark,ticket,help,model].join('-');
  const intro=copy?sealLines.sent:sealLines.intro;
  const heading=ending?.title ?? (crew?message.title:sealLines.title);
  const note=message.text.split(/(?<=[.!?]) /);
  const ask=!crew?'Who goes first?':count?'How many '+mark+'s out of all the windows?':'What do the '+crew+' want?';
  const who=help && settings?.whosWho!=='off' ? '“They” means the '+other(message.from)+'. “We” means the '+message.from+'.' : '';
  const example=model?'Example. '+sealLines.model:'';
  const yours='Your turn. '+sealLines.count;
  const answer=windows.filter(m=>m===mark).length;
  const result=ending ? answer+' out of '+windows.length+' windows '+(answer===1?'is':'are')+' open.' : '';
  const error=!crew || !mark || ending ? '' : !count ? 'The '+other(crew)+' want the '+mark+'s. What about the '+crew+'?'
    : ticket===undefined ? '' : open ? 'That opens the '+open+'s. Count the '+mark+'s.'
    : 'Count the whole row. Include the suns and the stars.';
  const reply=example || who || error;
  const rowWords='Row '+row+'. '+windows.join(', ')+'.';
  const choices=!crew ? Object.values(groups) : count ? tickets.map(([a,b])=>a+' out of '+b) : Object.values(marks);
  const mail=[heading,...note];
  const stamp='Loop’s bat is on your moon!';
  const lines=ending ? [ending.result,result,...(copy?[stamp]:[]),islands[author!].name+' wrote back!'] : [
    ...(reply?[reply]:[]),...(model?[yours]:[]),...(!crew?[intro]:count?[rowWords]:mail),ask,...choices,
  ];
  const speaking=read.key===id ? lines[read.line] : read.key===id+'-letter' ? mail[read.line] : undefined;
  const speakingLine=(text:string)=><span data-speaking={speaking===text}>{text}</span>;
  const reading=read.key===id+'-letter';
  const sentences=<span id="seal-words">{note.map(line=>
    <span key={line} data-speaking={speaking===line}>{line}{' '}</span>)}</span>;
  // An existing act or half-finished ticket keeps its picture when the mail arrives.
  const stage={windows,crew,open,show:!!act,sent:copy,delivering:sent && !crew};
  const description=[rowWords,open?'The '+open+' windows open.':'',ending?.result].filter(Boolean).join(' ');

  // Entering from the pond stamps this turn without replacing any choices made here.
  const received=useRef(false);
  useLayoutEffect(()=>{
    if (sent && !received.current && !book.trail.sent) {
      received.current=true;
      save({...book.trail,sent:true});
    }
  },[sent,book.trail.sent]);

  useLayoutEffect(()=>{
    if (!returning && prompt && target.current) {
      target.current.focus({preventScroll:true});
      target.current.closest('section')?.scrollIntoView({block:'nearest'});
      return;
    }
    if (focus && author && root.current?.querySelector('.post-ticket button')===document.activeElement) return;
    title.current?.focus({preventScroll:true});
    window.scrollTo(0,0);
    // Keep the active step in view on a short screen. Never leave focus above it.
    const play=root.current?.querySelector<HTMLElement>('.seal-play');
    if (!play) return;
    const jump=root.current?.querySelector<HTMLElement>('.seal-return');
    if (step==='read' && jump?.offsetHeight && !reply) {
      title.current?.scrollIntoView({block:'start'});
      return;
    }
    const goal=play.querySelector<HTMLElement>(ending ? '.seal-stage' : '.seal-choices');
    goal?.scrollIntoView({block:'nearest'});
    const nav=document.querySelector<HTMLElement>('.shell > .activity-tools');
    const edge=nav && getComputedStyle(nav).position==='sticky' ? nav.getBoundingClientRect().bottom : 0;
    if (title.current && title.current.getBoundingClientRect().top<edge)
      (goal?.querySelector<HTMLButtonElement>('button') ?? play).focus({preventScroll:true});
  },[phase,settings?.pictures,prompt]);
  useLayoutEffect(()=>{
    if (speaking) root.current?.querySelector<HTMLElement>('[data-speaking="true"]')?.scrollIntoView({block:'nearest'});
  },[speaking]);
  useLayoutEffect(()=>{
    const hint=root.current?.querySelector<HTMLElement>('.seal-feedback');
    if (!reply || !hint || document.activeElement===target.current) return;
    if (who) root.current?.querySelector('.seal-choices')?.scrollIntoView({block:'nearest'});
    hint.scrollIntoView({block:'nearest'});
    const current=document.activeElement;
    if (current?.closest('.seal-actions')) current.scrollIntoView({block:'nearest'});
    const pos=hint.getBoundingClientRect();
    if (pos.top<0 || current && current.getBoundingClientRect().top<0) {
      hint.focus({preventScroll:true});
      hint.scrollIntoView({block:'nearest'});
    }
  },[reply,phase,who]);

  function jump(toLetter:boolean) {
    stopSpeaking();
    const destination=toLetter ? title.current : root.current?.querySelector<HTMLElement>('.seal-choices');
    const focus=destination?.querySelector<HTMLButtonElement>('[aria-pressed=true]') ??
      destination?.querySelector<HTMLButtonElement>('.seal-options button') ?? destination;
    focus?.focus({preventScroll:true});
    destination?.scrollIntoView({block:toLetter?'start':'end'});
  }

  function chime(symbol:Mark) {
    sfx.pixel(symbol==='sun'?[330,392,494,659]:[523,659,784,523]);
  }
  function change(next:SealTrail) {
    stopSpeaking();
    if (prompt) setReturning(true);
    if (next.mark && finished(next)) chime(next.mark);
    else sfx.soft();
    save({...next,...(copy && {sent:true})});
  }
  function begin(pair:Crew,which=letter) { change({letter:which,row,crew:pair}); }
  function startRequest() {
    if(!goal) return;
    if(crew && !ending) { setReturning(true); return jump(false); }
    const pair=goal.crew;
    begin(pair,goal.mark==='sun'?pair:other(pair));
  }
  function rowChange(next:Row) { change({letter,row:next,crew,mark}); }
  function openAlbum(next?:'list'|SealAct) {
    stopSpeaking();setAlbum(next);onPage(next && next!=='list'?invited(next):next);
  }
  const returnTo=backLabel ?? (sent?'Paper Moon Island':'Fly the mail');
  const back=<Btn className="small" onPress={onExit} aria-label={'Back to '+returnTo}>
    <span aria-hidden>←</span> {returnTo}
  </Btn>;
  const header=<div className="row pond-top">
    <h1>Seal Rocks</h1><span className="spacer"/>
    {!album && book.acts.length>0 && <Btn className="small" onPress={()=>openAlbum('list')}>My acts · {book.acts.length}</Btn>}
    {back}
  </div>;
  if (album==='list') return <>{header}
    <section className="pond-album stack">
      <div className="row"><h2 ref={title} tabIndex={-1}>My acts</h2>
        <Btn className="small primary" onPress={()=>openAlbum()}>Back to my turn</Btn></div>
      <p>Pick an act. Skip will keep your place.</p>
      <div className="pond-cards">{book.acts.map(a=>{
        const label=sealAct(a.crew,a.mark).title;
        return <Btn key={label} className="pond-card" onPress={()=>openAlbum(a)}>
          <PixelStage still label="" scene={label}
            draw={(p,t,c)=>drawSeal(p,{...a,windows:sealRows[a.row].windows,open:a.mark,show:true},t,c)}/>
          <strong>{label}</strong>
        </Btn>;
      })}</div>
    </section>
  </>;

  const request=prompt && wanted && goal && <section className="next-act" aria-label="Next act">
      <div>
        <h2>{showName(wanted)}</h2>
        <p>{crew && !ending?'Your turn is still here. This show can wait.':
          'The '+goal.crew+' have a part. Read which windows they want.'}</p>
      </div>
      <button ref={target} className="btn small sun-btn" onClick={startRequest}>
        {crew && !ending?'Go to my turn':'Start '+showName(wanted)}
      </button>
    </section>;
  return <>{header}
    {!(returning && ending) && request}
    <div className="pond-trip seal-trip" data-step={step} ref={root}>
      <section className="air-paper pond-letter stack seal-letter" aria-label={ending?'The show':'The letter'}>
        <h2 tabIndex={-1} ref={title} data-speaking={speaking===heading}>{heading}</h2>
        {ending ? <>
          <p>{speakingLine(ending.result)}</p>
          <div className="seal-count" data-speaking={speaking===result}>
            <Fraction part={answer} whole={windows.length}/>{result}
          </div>
        </> : crew ? canSpeak ?
          <button className="seal-message" aria-label={reading?'Stop reading the note':'Hear the note'}
            aria-describedby="seal-words" aria-pressed={reading}
            onClick={()=>reading ? stopSpeaking() : speak(mail,id+'-letter')}>
            <span aria-hidden>{reading?'⏹':'🔊'}</span> {sentences}
          </button> : <p>{sentences}</p> : <p>{speakingLine(intro)}</p>}
        {crew && !ending && <Btn className="seal-return small" onPress={()=>jump(false)}>
          {count?'Go to tickets':'Go to choices'} <span aria-hidden>↓</span>
        </Btn>}
        {copy && crew && <p className="seal-stamp">{speakingLine(stamp)}</p>}
        <div className="row pond-tools">
          <FlightVoice lines={lines} id={id} autoCount={model?2:reply?1:undefined}/>
        </div>
      </section>
      {count && !ending && <div className="seal-selector">
        <div className="row seal-rows" role="group" aria-label="Choose a row">
          {(['A','B'] as const).map(r=><Btn key={r} className="small" aria-pressed={row===r} onPress={()=>{if(row!==r) rowChange(r);}}>Row {r}</Btn>)}
        </div>
        {settings?.pictures===false && <div className="seal-words" data-speaking={speaking===rowWords}>{rowWords}</div>}
      </div>}
      <section className="seal-play" tabIndex={-1} aria-label={ending ? ending.title+'. '+ending.result : 'Skip’s stage'}>
        <div className="seal-stage" data-speaking={speaking===rowWords && settings?.pictures!==false}>
          <PixelStage scene={scene} label={description} draw={(p,t,c)=>drawSeal(p,stage,t,c)}/>
        </div>
        {author && <LetterButton id={author} focus={focus} open={()=>onLetter(author,viewing?author:undefined)}/>}
        {returning && ending && prompt && wanted && <Btn className="small" onPress={startRequest}>
          Start {showName(wanted)}
        </Btn>}
        {!ending && <div className="seal-choices">
          <strong data-speaking={speaking===ask}>{ask}</strong>
          <div className="seal-options" role="group" aria-label={ask}>
            {!crew ? (['seals','gulls'] as const).map(pair=>
              <Btn className="sun-btn" key={pair} onPress={()=>begin(pair)}>
                {speakingLine(groups[pair])}
              </Btn>) : !count ? (['sun','star'] as const).map(symbol=>
              <Btn key={symbol} aria-pressed={mark===symbol} onPress={()=>change({letter,row,crew,mark:symbol})}>
                {settings?.pictures!==false && <span aria-hidden>{symbol==='sun'?'☀':'★'}</span>}
                {speakingLine(marks[symbol])}
              </Btn>) : tickets.map(([part,whole],i)=>
              <Btn className="seal-ticket" key={i} aria-label={choices[i]} data-speaking={speaking===choices[i]}
                aria-pressed={ticket===i} onPress={()=>change({letter,row,crew,mark,ticket:i as Ticket})}>
                <Fraction part={part} whole={whole}/>
              </Btn>)}
          </div>
          {crew && <Btn className="seal-return small" onPress={()=>jump(true)}>See note <span aria-hidden>↑</span></Btn>}
        </div>}
      </section>
      {crew && !ending && <div className="seal-feedback" tabIndex={-1} role="status">
          {model && <div className="seal-model">
            <div aria-hidden><b>★</b><b>★</b><b>☀</b><Fraction part={2} whole={3}/></div>
            <p>{speakingLine(example)}</p>
            <strong data-speaking={speaking===yours}>Your turn.<span className="seal-model-instruction"> {sealLines.count}</span></strong>
            <Btn className="seal-return small" onPress={()=>jump(false)}>Back to tickets <span aria-hidden>↑</span></Btn>
          </div>}
          {!model && speakingLine(reply)}
      </div>}
      <div className="seal-actions">
        {act && <Btn className="primary small" onPress={()=>{stopSpeaking();chime(act.mark);setTake(n=>n+1);}}>Play again</Btn>}
        {viewing ? <>
          <Btn className="small" onPress={()=>openAlbum('list')}>My acts</Btn>
          <Btn className="small" onPress={()=>openAlbum()}>Back to my turn</Btn>
        </> : crew && <>
          {count && !ending && <Btn className="small" aria-pressed={!!model} onPress={()=>change({...trail,model:!model})}>
            {model?'Hide example':'Show me how'}
          </Btn>}
          {!count && settings?.whosWho!=='off' && <Btn className="small" aria-pressed={!!help} onPress={()=>change({...trail,help:!help})}>
            {help?'Hide names':'Who are they?'}
          </Btn>}
          <Btn className="small" onPress={()=>begin(crew,nextLetter[letter])}>Another note</Btn>
          <Btn className="small" onPress={()=>begin(other(crew))}>Try the {other(crew)}</Btn>
          {ending && <Btn className="small" onPress={()=>rowChange(row==='A'?'B':'A')}>Try row {row==='A'?'B':'A'}</Btn>}
        </>}
        {sent && onMail && <Btn className="small" onPress={onMail}>Fly the mail</Btn>}
      </div>
    </div>
  </>;
}
