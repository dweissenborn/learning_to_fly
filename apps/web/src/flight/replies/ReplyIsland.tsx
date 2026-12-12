import { useLayoutEffect, useRef, useState } from 'react';
import { Btn } from '../../ui';
import { sfx, stopSpeaking, useReading } from '../../media';
import { useSettings } from '../../db';
import { PixelStage } from '../PixelStage';
import { FlightVoice } from '../FlightVoice';
import { voyages } from './book';
import { StampBack } from './StampBack';
import { change, choose, current, slot, task, type Passport, type Journey } from './passport';
import { complete, controls, connections, describe, directions, hintMove, play, start, type Board } from './play';
import { type Edition, type Writer, islands, feedback as countFeedback, quantity, showName } from './letters';
import { countPicture, example, hit, playPicture, type Action } from './boardArt';
import { animal, land, water } from './land';
import { rect } from '../../arcade/pixels';
import './post.css';

type Props={id:Writer;back:string;onExit:()=>void;onLetters:()=>void};
export function ReplyIsland(props:Props) {
  const {book,save,saveFailed}=voyages[props.id].useBook();
  return <main className="ripple reply">
    {saveFailed && <p role="alert">Keep this game open. Ask a grown-up for help saving your letter.</p>}
    {book && <Visit {...props} book={book} save={save}/>}
  </main>;
}

function shortcuts(b:Board,i:number) {
  if (b.kind==='zig') return i?'ArrowUp':'ArrowDown';
  if (b.kind==='flick') return 'Arrow'+directions[i];
  if (b.kind==='rusty' && i===4) return '5 r';
  return String(i+1);
}
function controlTitle(b:Board,text:string,i:number) {
  if (b.kind==='rusty' && i<4) return text+', '+connections[b.rails[i]];
  if (b.kind==='fern') return text+(b.lights[i]?', on':', off');
  return text;
}

function Visit({id,book,save,back,onExit,onLetters}:Props & {book:Passport;save:(j:Journey)=>void}) {
  const {trail,stamps}=book, {edition:e}=trail;
  const t=current(trail), step=task(id,trail), b=t.game;
  const island=islands[id], {name,game}=island, l=island.letters[e];
  const settings=useSettings();
  const [action,setAction]=useState<Action>();
  const [blocked,setBlocked]=useState('');
  const [take,setTake]=useState(0);
  const [note,setNote]=useState(false);
  const noteBefore=useRef(false);
  const title=useRef<HTMLHeadingElement>(null);
  const feedback=useRef<HTMLDivElement>(null);
  const focusHint=useRef(false);
  const reading=useReading();
  const read=step==='read', count=step==='count', won=step==='prize';
  const demo=count && !!t.model;
  const round=b && !won ? describe(b,e) : undefined;
  const heading=demo?name+'’s example':won?l.prize:b?game:name+'’s '+(e?'second ':'')+'letter';
  const stage=demo?'Watch one first':won?'Stamp earned':b?island.island:read?'Read the clue':'Work it out';
  const question=read?l.read:count?l.count:round?.ask ?? '';
  const choices=read?l.choices:count?l.numbers.map(n=>quantity(l,n)):b&&!won?controls(b):[];
  const keys=b?choices.map((_,i)=>shortcuts(b,i)):[];
  const help=read?(t.help?l.clue:''):count?t.model?l.model:t.help?countFeedback(id,e,t.amount):''
    :round && (t.help?round.hint:blocked) || '';
  const noteLines=count?l.lines.slice(id==='fern'?1:2):l.lines;
  const phrases=noteLines.flatMap(s=>s.split(/(?<=[.!?]) /));
  const tips=help?help.split(/(?<=[.!?]) /):[];
  const lines=demo?l.model.split(/(?<=[.!?]) /):note?phrases:[
    ...tips,
    ...(won?[l.ending]:b?[round!.status,round!.detail]:phrases),
    ...(question?[question]:[]),...choices.map((s,i)=>b?controlTitle(b,s,i):s),
  ];
  const scene=JSON.stringify([id,e,t,take]);
  const voice=scene+'-'+note+'-'+blocked;
  const spoken=reading.key===voice ? lines[reading.line] : undefined;
  const words=(s:string)=><span data-speaking={spoken===s}>{s}</span>;
  const picture=settings?.pictures!==false;
  const label=demo?l.model:won?l.ending:b?round!.status+'. '+round!.detail:count?l.lines.join(' '):island.preview;
  const phase=[id,e,step,demo].join('-');

  function focusStep() {
    const h=title.current;
    if(!h) return;
    h.focus({preventScroll:true});
    const area=h.closest('.post-stage');
    if(!area) return;
    const bar=document.querySelector<HTMLElement>('.shell > .activity-tools');
    const edge=bar && getComputedStyle(bar).position==='sticky'?bar.getBoundingClientRect().bottom:0;
    const rect=area.getBoundingClientRect();
    if (rect.top<edge || rect.bottom>innerHeight) window.scrollBy(0,rect.top-edge-7);
  }
  useLayoutEffect(()=>{focusStep();},[phase]);
  useLayoutEffect(()=>{
    if (noteBefore.current===note) return;
    noteBefore.current=note;
    const area=title.current?.closest('.post-stage');
    const target=area?.querySelector<HTMLElement>(note?'.post-letter':'.post-answers button');
    if (!target) return;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:note?'start':'center'});
  },[note]);
  useLayoutEffect(()=>{
    if (demo && take) title.current?.closest('.post-stage')?.querySelector('.post-frame')?.scrollIntoView({block:'nearest'});
    else if (help) {
      if(focusHint.current) feedback.current?.focus({preventScroll:true});
      focusHint.current=false;
      feedback.current?.scrollIntoView({block:'nearest'});
    }
    else if (won && take) title.current?.closest('.post-stage')?.querySelector('.post-frame')?.scrollIntoView({block:'nearest'});
    else if (b?.kind==='rusty' && b.ride && !won) {
      title.current?.closest('.post-pane')?.querySelector('.post-detail')?.scrollIntoView({block:'nearest'});
    }
  },[help,take]);
  useLayoutEffect(()=>{
    if (spoken) title.current?.closest('.post-stage')?.querySelector('[data-speaking="true"]')?.scrollIntoView({block:'nearest'});
  },[spoken]);

  function jump(toClue:boolean) {
    const area=title.current?.closest('.post-pane');
    const target=toClue?title.current:
      area?.querySelector<HTMLElement>('.post-answers .sun-btn, .post-answers [aria-pressed=true]') ??
      area?.querySelector<HTMLElement>('.post-answers button');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:toClue?'start':'center'});
  }
  function respond(i:number) {
    stopSpeaking();
    const next=choose(id,trail,read?i:l.numbers[i]);
    if(step!==task(id,next)) sfx.pixel(read?[392,523]:[392,523,659,784]);
    else sfx.soft();
    save(next);
  }
  function move(n:number) {
    if(!b || won || note) return;
    stopSpeaking();
    const next=play(b,e,n);
    if(next===b) {
      setBlocked('The wind stops here. Try another way.');
      return;
    }
    setBlocked('');setNote(false);
    setAction({before:b,key:n});
    setTake(x=>x+1);
    if(complete(next,e)) sfx.pixel([330,440,494,659,784]);
    else if(b.kind==='fern') sfx.song([392,440,523,587,659][n]);
    else sfx.pixel(b.kind==='rusty'?[330,294]:[392,523]);
    save(change(trail,{...t,game:next,help:false}));
  }
  // A restored board can appear between input events. Accept its first
  // key before paint and retire the old controls in the same commit.
  useLayoutEffect(()=>{
    if(!b || won || note) return;
    const stage=title.current?.closest('.post-stage');
    function onKey(event:KeyboardEvent) {
      if(event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.defaultPrevented ||
          document.querySelector('[role=dialog]')) return;
      // Tapping the picture can leave focus on the body. A key pressed
      // while navigating the toolbar belongs to that control instead.
      const target=event.target;
      if(target instanceof Element && target!==document.body &&
          (!stage?.contains(target) || target.closest('input, textarea, select, [contenteditable]'))) return;
      const n=keys.findIndex(list=>list.split(' ').includes(event.key));
      if(n<0) return;
      event.preventDefault();
      if(!event.repeat) move(n);
    }
    window.addEventListener('keydown',onKey);
    return ()=>window.removeEventListener('keydown',onKey);
  });
  function resume(edition:Edition) {
    stopSpeaking();setNote(false);setAction(undefined);setBlocked('');
    save({...trail,edition});
  }
  function resetGame() {
    stopSpeaking();setNote(false);setBlocked('');setAction(undefined);
    save(change(trail,{pick:l.pick,amount:l.answer,game:start(id,e)}));
  }
  const other:Edition=e?0:1;
  const otherLabel=stamps.includes(slot(other))?'Letter '+(other+1):
    trail[slot(other)]?'Continue letter '+(other+1):'Open another letter';
  return <>
    <header className="row pond-top post-top">
      <Btn className="small" aria-label={'Back to '+back} onPress={onExit}>← {back}</Btn>
      <h1>{island.island}</h1>
      {back!=='Show mail' && <Btn className="small" onPress={onLetters}>Show mail</Btn>}
    </header>
    <div className="post-stage" data-step={step} data-writer={id} data-note={note}>
      <div className="post-frame">
        <div className="post-picture" data-play={!!round && !note} onClick={ev=>{
          if (!round || !b || note) return;
          const area=ev.currentTarget.getBoundingClientRect();
          const n=hit(b,e,(ev.clientX-area.left)*256/area.width,(ev.clientY-area.top)*144/area.height);
          if(n!==undefined) move(n);
        }}>
          <PixelStage scene={scene} label={label} draw={(p,time)=>{
            if(demo && picture) example(p,id,e,time);
            else if(b) playPicture(p,b,e,time,!!t.help,action);
            else if(!picture) {
              rect(p,0,0,256,144,'#3584b4');
              water(p,id,time,111);
              animal(p,id,128,115,time,4);
            }
            else if(count) countPicture(p,id,e,time,!!(t.help||t.model),t.amount);
            else land(p,id,e,time);
          }}/>
        </div>
        <div className="post-meter" role="status">
          {demo?'Example':round?words(round.status):won?name+'’s stamp · '+stamps.length+' of 2':showName(id)+' · '+name}
        </div>
      </div>
      <section className="post-pane" aria-label={heading}>
        <div className="post-label">{stage}</div>
        <h2 tabIndex={-1} ref={title}>{note?name+'’s letter':words(heading)}</h2>
        {demo?<div className="post-demo">
          <p>{lines.map(s=><span key={s}>{words(s)}{' '}</span>)}</p>
          <Btn className="primary" onPress={()=>{ stopSpeaking();save(change(trail,{...t,model:false,help:false})); }}>Back to my turn</Btn>
          <div className="post-tools">
            {picture && <Btn className="small" onPress={()=>setTake(n=>n+1)}>Watch again</Btn>}
            <FlightVoice lines={lines} id={voice}/>
          </div>
        </div>:<>
        {!won && !note && <Btn className="post-jump small" onPress={()=>jump(false)}>
          {b?'Go to controls':'Go to choices'} <span aria-hidden>↓</span>
        </Btn>}
        {won && <p>{words(l.ending)}</p>}
        {(!b || note) && <div className="post-letter" tabIndex={-1}>
          {note && <Btn className="small" onPress={()=>setNote(false)}>Hide letter</Btn>}
          {noteLines.map((line,i)=><p key={line} data-clue={!!t.help && !note && (read?i===1:true)}>{line.split(/(?<=[.!?]) /).map(s=><span key={s}>{words(s)}{' '}</span>)}</p>)}
        </div>}
        {note?<div className="post-tools">
          <Btn className="primary" onPress={()=>setNote(false)}>Back to game</Btn>
          <FlightVoice lines={lines} id={voice}/>
        </div>:<>
        {round && <p className="post-detail" role="status">{words(round.detail)}</p>}
        {!won && <strong className="post-question">{words(question)}</strong>}
        {help && <div ref={feedback} role="status" tabIndex={-1} className="post-feedback">
          {tips.map((text,i)=><span key={i}>{words(text)}{' '}</span>)}
        </div>}
        {won ? <>
          <div className="post-answers">
            <Btn className="sun-btn" onPress={()=>resume(other)}>{otherLabel}</Btn>
          </div>
          <StampBack key={id+e} id={id} e={e}/>
          <div className="post-answers">
            <Btn onPress={resetGame}>Play {game} again</Btn>
            <Btn className="small" onPress={()=>{sfx.pixel([440,523,659]);setTake(x=>x+1);}}>See my stamp again</Btn>
          </div>
        </> : <div className="post-answers" role="group" aria-label={question}>
          {choices.map((text,i)=>{
            const picked=read?t.pick===i:count?t.amount===l.numbers[i]:undefined;
            const guided=b && t.help && hintMove(b,e)===i;
            const icon=b?.kind==='zig'?['↓','↑'][i]:b?.kind==='flick'?['↑','→','↓','←'][i]:'';
            const spokenText=b?controlTitle(b,text,i):text;
            return <Btn key={step+i} aria-label={spokenText} aria-pressed={picked} data-speaking={spoken===spokenText}
              render={props=><button {...props} aria-keyshortcuts={keys[i]}/>}
              className={guided?'sun-btn':b?'post-pad':''} onPress={()=>b?move(i):respond(i)}>
              {icon && <span aria-hidden>{icon}</span>}{text}
              {b?.kind==='fern' && <span className="bell-state">{b.lights[i]?'On':'Off'}</span>}
            </Btn>;
          })}
        </div>}
        <div className="post-tools">
          {!won && <Btn className="small post-jump" onPress={()=>jump(true)}>{b?'See how to play':'See clue'} <span aria-hidden>↑</span></Btn>}
          {!won && <Btn className="small" aria-pressed={!!t.help} onPress={event=>{
            focusHint.current=!t.help && (event.pointerType==='keyboard' || event.pointerType==='virtual');
            stopSpeaking(); setBlocked('');save(change(trail,{...t,model:false,help:!t.help}));
          }}>{t.help?'Hide hint':'Hint'}</Btn>}
          {count && <Btn className="small" onPress={()=>{
            stopSpeaking();save(change(trail,{...t,help:false,model:true}));
          }}>Show me how</Btn>}
          {round && <Btn className="small" onPress={()=>setNote(true)}>See letter</Btn>}
          <FlightVoice lines={lines} id={voice} autoCount={help?tips.length:round?(action?1:3):undefined}/>
          {!won && stamps.includes('first') && <Btn className="small" onPress={()=>resume(other)}>{otherLabel}</Btn>}
        </div>
        </>}
        </>}
      </section>
    </div>
  </>;
}
