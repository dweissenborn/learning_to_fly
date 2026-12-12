import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Pen } from '../../arcade/pixels';
import { useSettings } from '../../db';
import { sfx, speak, stopSpeaking, useReading } from '../../media';
import { Btn, SpeakBtn } from '../../ui';
import { PixelStage } from '../PixelStage';
import type { Parade } from '../flagPlay';
import type { Encore } from '../moonStory';
import { usePost } from './book';
import { type Guest, drawFlagGuest, drawMoonGuest, flagFinds, moonFinds } from './encoreArt';
import { islands } from './letters';
import { slot } from './passport';
import { drawSeaGuest, seaFinds } from './seaGuests';
import { token } from './tokens';
import { drawWorkshop, workshopFinds } from './workshopArt';
import './visitors.css';

type Props={
  place:string; choices:readonly Guest[]; onPlay?:()=>void; wordsOnly?:boolean; first?:Guest;
  draw:(p:Pen,g:Guest,t:number,contrast:boolean)=>void;
};
const stamp=(g:Guest)=>g.id+g.e;
const finds={...seaFinds,...flagFinds,...moonFinds};

function useEligible(choices:readonly Guest[]) {
  const mail=usePost();
  return choices.filter(g=>mail?.[g.id]?.stamps.includes(slot(g.e)));
}

function StampPicture({g}:{g:Guest}) {
  return <PixelStage scene={stamp(g)} label="" still draw={p=>token(p,g.id,g.e,128,72,8)}/>;
}

// Keep the landing visible. A deliberate press takes a short screen to
// the choices below the stage without choosing a guest for the player.
export function StampLink({place}:{place:keyof typeof finds}) {
  const [first]=useEligible(finds[place]);
  const pictures=useSettings()?.pictures;
  const target='visits-'+place;
  useLayoutEffect(()=>{
    if(!first) return;
    // The stamp lookup can finish a frame after the play area scrolled
    // into view. Make room below the controls only if the stage still fits.
    const play=document.querySelector('.pond-coast .guest-link')?.parentElement;
    if(!play) return;
    const box=play.getBoundingClientRect();
    if(box.bottom>innerHeight && box.height+12<=innerHeight && box.top>=0 && box.top<innerHeight) {
      play.scrollIntoView({block:'nearest'});
    }
  },[first]);
  if(!first) return null;
  return <Btn className="small guest-link" aria-controls={target} onPress={()=>{
    stopSpeaking();
    const choice=document.getElementById(target)?.querySelector('button');
    choice?.focus({preventScroll:true});
    choice?.scrollIntoView({block:'center'});
  }}>
    {pictures && <StampPicture g={first}/>}
    <span>My stamps <span aria-hidden="true">↓</span></span>
  </Btn>;
}

// Play a consequence of two real discoveries. Visiting never sends a new
// move or changes the counts, crew, unfinished turn, or the original ending.
function Visitors({place,choices,draw,onPlay,wordsOnly,first}:Props) {
  const eligible=useEligible(choices);
  const settings=useSettings();
  const [take,setTake]=useState({stamp:first?stamp(first):'',n:first?1:0});
  const shown=useRef<HTMLDivElement>(null);
  const reading=useReading();
  const guest=eligible.find(g=>stamp(g)===take.stamp);
  const voice='guest-'+place+'-'+take.stamp+'-'+take.n;
  const spoken=reading.key===voice;
  const lines=guest?[guest.line]:eligible.map(g=>g.action);
  useLayoutEffect(()=>{
    if(!guest) return;
    const target=shown.current;
    if(!target) return;
    target.focus({preventScroll:true});
    const letter=target.parentElement;
    const bar=document.querySelector<HTMLElement>('.shell > .activity-tools');
    const top=bar && getComputedStyle(bar).position==='sticky'?bar.getBoundingClientRect().bottom:0;
    const fits=letter && letter.offsetHeight+top<=innerHeight;
    (fits?letter:target).scrollIntoView({block:'nearest'});
    const y=target.getBoundingClientRect().top;
    if(y<top) window.scrollBy(0,y-top-7);
  },[voice,guest?.line]);
  useEffect(()=>{
    if(!guest) return;
    if(settings?.readAloud) void speak([guest.line],voice);
    return stopSpeaking;
  },[voice,guest?.line,settings?.readAloud]);
  if(!eligible.length) return null;
  return <section id={'visits-'+place} className="stamp-guests" aria-label="Visitors from my stamps">
    <div className="guest-letter">
      {guest && <div className="guest-visit" tabIndex={-1} ref={shown}>
        {!wordsOnly && <PixelStage scene={voice} label={guest.line} draw={(p,t,c)=>draw(p,guest,t,c)}/>}
        <p aria-live="polite" data-speaking={spoken}>{guest.line}</p>
      </div>}
      <div className="guest-invites">
        <strong>{place in workshopFinds?'My show stamps':'My stamps'}</strong>
        <div className="guest-buttons">
          {eligible.map((g,i)=><Btn key={stamp(g)} className="small" aria-pressed={stamp(g)===take.stamp}
            data-speaking={!guest && spoken && reading.line===i}
            onPress={()=>{
              stopSpeaking();onPlay?.();
              if(!settings?.readAloud) sfx.pixel([392,523,659]);
              setTake(prev=>({stamp:stamp(g),n:prev.n+1}));
            }}>
            {!wordsOnly && settings?.pictures!==false && <StampPicture g={g}/>}
            <span>{g.action}</span>
          </Btn>)}
          <SpeakBtn className="small" k={voice} lines={lines} label={guest?'Hear the visit':'Hear choices'}/>
        </div>
      </div>
    </div>
  </section>;
}

export function SeaVisitors({shore,stop}:{shore:keyof typeof seaFinds;stop?:()=>void}) {
  return <Visitors key={shore} place={shore} choices={seaFinds[shore]} onPlay={stop}
    draw={(p,g,t,c)=>drawSeaGuest(p,shore,g.id,g.e,t,c)}/>;
}

export function MoonVisitors({show,wave,stop}:{show:Encore;wave:number;stop:()=>void}) {
  return <Visitors key={show+wave} place={show} choices={moonFinds[show]} onPlay={stop}
    draw={(p,g,t,c)=>drawMoonGuest(p,show,wave,g.id,g.e,t,c)}/>;
}

export function FlagVisitors({parade}:{parade:Parade}) {
  return <Visitors key={parade} place={parade} choices={flagFinds[parade]}
    draw={(p,g,t,c)=>drawFlagGuest(p,parade,g.id,g.e,t,c)}/>;
}

function Invitation({g,name,pictures,invite}:{g:Guest;name:string;pictures:boolean;invite:()=>void}) {
  const [earned]=useEligible([g]);
  if(!earned) return null;
  return <Btn className="small guest-link" onPress={()=>{stopSpeaking();invite();}}>
    {pictures && <StampPicture g={g}/>}
    <span>Bring my {name}</span>
  </Btn>;
}

export function WorkshopGuest({port,pictures,invite,play}:{port:string;pictures:boolean;invite?:()=>void;play?:boolean}) {
  const entry=workshopFinds[port];
  if(!entry) return null;
  const name=islands[entry.id].letters[entry.e].prize.toLowerCase();
  const g={...entry,action:'Try my '+name};
  if(invite) return <Invitation g={g} name={name} pictures={pictures} invite={invite}/>;
  return <Visitors key={port} place={port} choices={[g]} wordsOnly={!pictures} first={play?g:undefined}
    draw={(p,_g,t,c)=>drawWorkshop(p,port,t,c)}/>;
}
