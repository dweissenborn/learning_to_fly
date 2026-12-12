import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, useSettings } from '../../db';
import { speak, stopSpeaking, useReading } from '../../media';
import { project } from '../../questBoards';
import { Btn, SpeakBtn } from '../../ui';
import { PixelStage } from '../PixelStage';
import { rippleKey, validRipple } from '../rippleSave';
import { shores } from '../rippleStory';
import { islands, type Edition, type Writer } from './letters';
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

// A writer can invite the player before Dot or Pip has met them. Loop's
// shows are open even when the player hasn't lit the night flight yet.
const cave='On Ripple Island, try Echo cave.';
const reeds='On Ripple Island, try Reed band.';
const loop='Fly the mail. Open Loop’s note. ';
type Clue=[question:string,route:string];
const clues:Record<Writer,[Clue,Clue]>={
  zig:[['Can my shell sing back?',cave],['How high can my beetle climb?',reeds]],
  flick:[['Can my fish leap past a whale?',loop+'Try Shell on Sea bridge.'],['Can a ray swim through bubbles?',cave]],
  rusty:[['A boat between two moons?',loop+'Try Moon on Pond bridge.'],['Can my worm dance to a song?',reeds]],
  fern:[['Can one heart shine twice?',cave],['Will the moon wear my crown?',loop+'Try Moon on Sea bridge.']],
};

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
  const [question,route]=clues[id][e];
  return {id,e,question,route,sender:islands[id].name+'’s clue'};
}
type Note=NonNullable<ReturnType<typeof stampNote>>;

// Key the query as well as the flip. Switching stamps can't briefly keep
// the previous visitor's note open while the next read is pending.
export function StampBack({id,e}:Stamp) {
  return <Delivery key={id+e} id={id} e={e}/>;
}

function Delivery({id,e}:Stamp) {
  const note=useLiveQuery(async()=>{
    const pip=seaFinds.whalesong.some(v=>v.id===id && v.e===e);
    const [earned,landed]=await db.kv.bulkGet([replyKeys[id],pip?'bookmark:airmail':rippleKey]);
    return stampNote({id,e},earned?.value,landed?.value);
  },[id,e]);
  return note?<Postcard key={note.sender} note={note}/>:null;
}

function Postcard({note}:{note:Note}) {
  const [turn,setTurn]=useState(0);
  const root=useRef<HTMLDivElement>(null);
  const touched=useRef(false);
  const settings=useSettings();
  const reading=useReading();
  const {id,e,sender,question}=note;
  const clue='route' in note;
  const played=!clue && turn>1;
  const message=played?note.line:question;
  const voice='stamp-back-'+id+e+'-'+turn;
  const lines=clue?[sender,question,note.route,'Look for My stamps.']:played?[message]:[sender,question,note.action];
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
      {clue?'Where can my stamp play?':<><span aria-hidden>↶</span>Turn my stamp over</>}
    </Btn>:
      <section tabIndex={-1} className="stamp-page" aria-label={sender} data-clue={clue}>
        {!played && <div className="stamp-from">
          <strong data-speaking={spoken===sender}>{sender}</strong>
          {settings?.pictures && <PixelStage still label="" scene={voice} draw={p=>{
            p.fillStyle='#264178';p.fillRect(0,0,256,144);
            token(p,id,e,128,68,8);
          }}/>}
        </div>}
        {played && <PixelStage label={message} scene={voice} draw={(p,t,c)=>drawSeaGuest(p,note.shore,id,e,t,c)}/>}
        <p data-speaking={spoken===message}>{message}</p>
        {clue && <p><span data-speaking={spoken===note.route}>{note.route}</span>{' '}
          <span data-speaking={spoken===lines[3]}>Look for <strong>My stamps</strong>.</span></p>}
        <div className="stamp-actions">
          {!clue && <Btn className="small primary" data-speaking={spoken===note.action} onPress={()=>flip(turn+1)}>
            {played?'See it again':note.action}
          </Btn>}
          <SpeakBtn lines={lines} k={voice} label={clue?'Hear clue':played?'Hear visit':'Hear note'} className="small"/>
          <Btn className="small" onPress={()=>flip(0)}>Back to stamp</Btn>
        </div>
      </section>}
  </div>;
}
