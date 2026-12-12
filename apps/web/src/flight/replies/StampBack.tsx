import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, useSettings } from '../../db';
import { speak, stopSpeaking, useReading } from '../../media';
import { project } from '../../questBoards';
import { Btn, SpeakBtn } from '../../ui';
import { PixelStage } from '../PixelStage';
import { rippleKey, validRipple } from '../rippleSave';
import { shores } from '../rippleStory';
import { type Edition, type Writer } from './letters';
import { passports, replyKeys, slot } from './passport';
import { drawSeaGuest, seaFinds } from './seaGuests';
import { token } from './tokens';
import './stampBack.css';

type Stamp={id:Writer;e:Edition};
type Shore=keyof typeof seaFinds;
const questions:Record<Writer,[string,string]>={
  zig:['Will the shell sing back?', 'Can a beetle climb my reed?'],
  flick:['Can a fish leap this high?', 'Who’s inside those bubbles?'],
  rusty:['Can I move the boat with my nose?', 'Can a worm dance?'],
  fern:['What shines below my heart?', 'Can mist lift a crown?'],
};
const visits=(Object.keys(seaFinds) as Shore[]).flatMap(shore=>
  seaFinds[shore].map(v=>({...v,shore,question:questions[v.id][v.e],
    sender:shore==='whalesong'?'Pip at Whalesong Island':'Dot at '+shores[shore].name})));
type Visit=typeof visits[number];

// A choice of shore is not a landing. The player may also have returned
// to an unfinished hop or song since earning the stamp on another device.
export function stampNote({id,e}:Stamp,passport:unknown,trip:unknown) {
  if(!passports[id].valid(passport) || !passport.fields.book.stamps.includes(slot(e))) return;
  const visit=visits.find(v=>v.id===id && v.e===e);
  if(!visit) return;
  if(visit.shore==='whalesong') {
    const stars=project('airmail',trip)?.fields.stars as {finished:string[]} | undefined;
    if(stars?.finished.includes('mist')) return visit;
  } else if(validRipple(trip) && trip.fields.book.scenes.some(s=>s.endsWith('-'+visit.shore))) return visit;
}

// Key the query as well as the flip. Switching stamps can't briefly keep
// the previous visitor's note open while the next read is pending.
export function StampBack({id,e}:Stamp) {
  return <Delivery key={id+e} id={id} e={e}/>;
}

function Delivery({id,e}:Stamp) {
  const visit=useLiveQuery(async()=>{
    const pip=seaFinds.whalesong.some(v=>v.id===id && v.e===e);
    const [earned,landed]=await db.kv.bulkGet([replyKeys[id],pip?'bookmark:airmail':rippleKey]);
    return stampNote({id,e},earned?.value,landed?.value);
  },[id,e]);
  return visit?<Postcard visit={visit}/>:null;
}

function Postcard({visit}:{visit:Visit}) {
  const [turn,setTurn]=useState(0);
  const root=useRef<HTMLDivElement>(null);
  const touched=useRef(false);
  const settings=useSettings();
  const reading=useReading();
  const {id,e,sender,question,action,line,shore}=visit;
  const played=turn>1;
  const voice='stamp-back-'+id+e+'-'+turn;
  const lines=played?[line]:[sender,question,action];
  const spoken=reading.key===voice?lines[reading.line]:undefined;
  function flip(next:number) {
    stopSpeaking();
    touched.current=true;
    setTurn(next);
  }
  useEffect(()=>{
    if(!turn) return;
    if(settings?.readAloud) void speak(lines,voice);
    return stopSpeaking;
  },[voice,settings?.readAloud]);
  useLayoutEffect(()=>{
    if(!touched.current) return;
    const target=root.current?.querySelector<HTMLElement>(turn?'.stamp-page':'button');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:turn?'start':'nearest'});
  },[turn]);

  return <div className="stamp-back" ref={root}>
    {!turn?<Btn className="small stamp-turn" onPress={()=>flip(1)}>
      <span aria-hidden>↶</span>Turn my stamp over
    </Btn>:
      <section tabIndex={-1} className="stamp-page" aria-label={sender}>
        {!played && <div className="stamp-from">
          <strong data-speaking={spoken===sender}>{sender}</strong>
          {settings?.pictures && <PixelStage still label="" scene={voice} draw={p=>{
            p.fillStyle='#264178';p.fillRect(0,0,256,144);
            token(p,id,e,128,68,8);
          }}/>}
        </div>}
        {played && <PixelStage label={line} scene={voice} draw={(p,t,c)=>drawSeaGuest(p,shore,id,e,t,c)}/>}
        <p data-speaking={spoken===(played?line:question)}>{played?line:question}</p>
        <div className="stamp-actions">
          <Btn className="small primary" data-speaking={spoken===action} onPress={()=>flip(turn+1)}>
            {played?'See it again':action}
          </Btn>
          <SpeakBtn lines={lines} k={voice} label={played?'Hear visit':'Hear note'} className="small"/>
          <Btn className="small" onPress={()=>flip(0)}>Back to stamp</Btn>
        </div>
      </section>}
  </div>;
}
