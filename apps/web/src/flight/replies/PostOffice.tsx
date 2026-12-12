import { useLayoutEffect, useRef, useState } from 'react';
import { Btn, SpeakBtn } from '../../ui';
import { stopSpeaking, sfx } from '../../media';
import { PixelStage } from '../PixelStage';
import { type Edition, type Writer, islands, showName, writers } from './letters';
import { type Mail, usePost } from './book';
import { type Passport, task } from './passport';
import { land } from './land';
import { captionFor, drawReturn, portsFor } from './homecoming';
import { StampBack } from './StampBack';
import './post.css';

export type OpenPost=(writer?:Writer)=>void;

function invitation(id:Writer,book?:Passport) {
  const {name,game}=islands[id];
  const phase=book && task(id,book.trail);
  if (!book || !Object.keys(book.trail.first).length) return 'Read '+name+'’s letter';
  if (phase==='prize') return 'Visit '+name+' again';
  if (phase==='game') return 'Continue '+game;
  return 'Continue '+name+'’s letter';
}

export function LetterButton({id,open,focus=false}:{id:Writer;open:OpenPost;focus?:boolean}) {
  const ref=useRef<HTMLDivElement>(null);
  const mail=usePost();
  useLayoutEffect(()=>{
    if(focus) ref.current?.querySelector('button')?.focus();
  },[focus]);
  const island=islands[id];
  return <div className="post-ticket" ref={ref}>
    <Btn className="sun-btn" onPress={()=>open(id)} aria-label={invitation(id,mail?.[id])}>
      <span className="post-thumb" aria-hidden>
        <PixelStage still label="" scene={id} draw={(p,t)=>land(p,id,0,t)}/>
      </span>
      <span><b>{island.name} wrote back!</b><span>{invitation(id,mail?.[id])} →</span></span>
    </Btn>
  </div>;
}

export function MailLink({open,focus=false}:{open:OpenPost;focus?:boolean}) {
  const mail=usePost(), n=Object.keys(mail??{}).length;
  const ref=useRef<HTMLDivElement>(null);
  const [initialFocus]=useState(focus);
  useLayoutEffect(()=>{
    if(initialFocus && n) ref.current?.querySelector('button')?.focus();
  },[initialFocus,n]);
  if(!n) return null;
  return <div className="post-shortcut" ref={ref}>
    <Btn className="small" onPress={()=>open()} aria-label="Show mail">
      <span className="post-envelope" aria-hidden/>Show mail · {n}
    </Btn>
  </div>;
}
function hintFor(id:Writer) {
  const {crew,mark}=islands[id].act;
  return 'Try the '+crew+' when they ask for '+mark+'s.';
}

export function ShowMail({open,back,onExit,onSeal,focus}:{
  open:OpenPost;back:string;onExit:()=>void;onSeal:(id?:Writer)=>void;focus?:Writer;
}) {
  const mail=usePost();
  const ref=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    if(!mail) return;
    const node=ref.current?.querySelector<HTMLElement>(focus?'[data-author="'+focus+'"]':'h1');
    node?.focus({preventScroll:true});
    node?.scrollIntoView({block:'nearest'});
  },[!!mail,focus]);
  return <main className="ripple reply" ref={ref}>
    <header className="row pond-top post-top">
      <Btn className="small" onPress={onExit} aria-label={'Back to '+back}>← {back}</Btn>
      <h1 tabIndex={-1}>Letters from the show</h1>
      {back!=='Seal Rocks' && <Btn className="small" onPress={()=>onSeal()}>Seal Rocks</Btn>}
    </header>
    <p className="post-intro">Choose an act to find its island.</p>
    {mail && <div className="post-map">
      {writers.map(id=>{
        const book=mail[id], island=islands[id];
        const label=book?invitation(id,book):'Try '+showName(id);
        const line=book?island.preview:hintFor(id);
        const lines=[showName(id),...(book?[island.name+' from '+island.island]:[]),line,label];
        return <section className="post-mail" data-open={!!book} key={id}>
          <h2>{showName(id)}</h2>
          <Btn className="post-card" data-author={id} onPress={()=>book?open(id):onSeal(id)}
            aria-label={label} aria-describedby={'scene-'+id}>
            {book?<PixelStage label="" scene={id} still draw={(p,t)=>land(p,id,book.trail.edition,t)}/>
              :<span className="post-closed"><span aria-hidden className="post-envelope"/></span>}
            <span className="post-byline">{book?island.island:'Seal Rocks'}</span>
            <span id={'scene-'+id}>{line}</span>
            <b>{label} →</b>
          </Btn>
          <div className="row">
            {book && <span>{book.stamps.length} of 2 stamps</span>}
            <SpeakBtn label="Hear clue" className="small" lines={lines} k={'post-card-'+id}/>
          </div>
        </section>;
      })}
    </div>}
  </main>;
}
export type StampScene={id:Writer;e:Edition};
type Picks=Record<string,StampScene>;
function collected(mail:Mail,port:string) {
  const stamps:StampScene[]=[];
  for(const id of Object.keys(mail) as Writer[]) {
    if(portsFor(id).includes(port)) {
      for(const key of mail[id]!.stamps) stamps.push({id,e:key==='first'?0:1});
    }
  }
  return stamps;
}
export function IslandPost({port,open,onSeal,focus=false,picks}:{port:string;open:OpenPost;onSeal:(id?:Writer)=>void;focus?:boolean;picks:Picks}) {
  const [initialFocus]=useState(focus);
  const mail=usePost();
  if(!mail) return null;
  return <AtPort key={port} mail={mail} port={port} open={open} onSeal={onSeal} focus={initialFocus} picks={picks}/>;
}
function AtPort({port,mail,open,onSeal,focus,picks}:{port:string;mail:Mail;open:OpenPost;onSeal:(id?:Writer)=>void;focus:boolean;picks:Picks}) {
  const stamps=collected(mail,port);
  const [take,setTake]=useState(0);
  const ref=useRef<HTMLElement>(null);
  const chosen=picks[port];
  const scene=stamps.find(s=>s.id===chosen?.id && s.e===chosen.e) ?? stamps.at(-1);
  useLayoutEffect(()=>{
    if (take) ref.current?.querySelector('.post-picture')?.scrollIntoView({block:'nearest'});
  },[take]);
  const local=writers.find(id=>portsFor(id).includes(port) && !!mail[id]);
  const author=local ?? writers.find(id=>portsFor(id).includes(port))!;
  const id=scene?.id??author;
  const island=islands[id], e=scene?.e??0;
  const line=scene?captionFor(port,id,e):mail[id]?island.preview:'Skip needs a director. '+hintFor(id);
  const text=scene?island.letters[e].prize:mail[id]?island.name+' wrote back!':showName(id);
  useLayoutEffect(()=>{
    if (focus) ref.current?.querySelector<HTMLElement>('.post-open')?.focus();
  },[focus]);
  return <section className="dock-mail" ref={ref} aria-label="Island post">
    {scene && <div className="post-picture">
      <PixelStage label={line} scene={id+'-'+e+'-'+take} draw={(p,t,c)=>drawReturn(p,port,id,e,t,c)}/>
    </div>}
    <div className="post-dock-text">
      <span className="post-label">Island post</span>
      <h3>{text}</h3>
      <p aria-live="polite">{line}</p>
      <div className="post-tools">
        {scene && <Btn className="small" onPress={()=>{setTake(n=>n+1);sfx.pixel([392,523]);}}>Play the scene</Btn>}
        <Btn className="small post-open" onPress={()=>mail[id]?open(id):onSeal(id)}>
          {mail[id]?invitation(id,mail[id]):'Go to Seal Rocks'}
        </Btn>
        <SpeakBtn label="Hear it" className="small" lines={[text,line]} k={'dock-'+id+port+e}/>
      </div>
      {scene && <StampBack key={id+e} id={id} e={e}/>}
      {stamps.length>1 && <div className="post-tools" role="group" aria-label="Play a stamp">
        {stamps.map(stamp=><Btn className="small" key={stamp.id+stamp.e}
          aria-pressed={stamp.id===id && e===stamp.e} onPress={()=>{
            stopSpeaking();picks[port]=stamp;setTake(n=>n+1);sfx.pixel([440,659]);
          }}>{islands[stamp.id].letters[stamp.e].prize}</Btn>)}
      </div>}
    </div>
  </section>;
}
