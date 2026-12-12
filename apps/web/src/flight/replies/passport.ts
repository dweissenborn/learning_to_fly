import { album, validPage, type IslandSave } from '../islandSave';
import { type Edition, type Writer, islands } from './letters';
import { type Board, bows, complete, gates, glide, start } from './play';

export type Turn = {
  pick?:Edition; amount?:number; model?:boolean; help?:boolean; game?:Board;
  round?:number; moves?:number; played?:number;
};
export type Journey = { edition:Edition; first:Turn; second?:Turn };
export type Stamp = 'first'|'second';
export type Passport = { trail:Journey; stamps:Stamp[] };
type Save = IslandSave<Passport>;
export const slot = (e:Edition):Stamp => e ? 'second' : 'first';
export const current = (j:Journey) => j[slot(j.edition)] ?? {};
export const change = (j:Journey,t:Turn):Journey => ({ ...j,[slot(j.edition)]:t });
export function stamp(j:Journey) {
  const {game}=current(j);
  return game && complete(game,j.edition) ? slot(j.edition) : undefined;
}
export function task(id:Writer,trail:Journey) {
  const t=current(trail);
  if (t.game) return complete(t.game,trail.edition)?'prize':'game';
  return t.pick===islands[id].letters[trail.edition].pick?'count':'read';
}
export function choose(id:Writer,j:Journey,n:number):Journey {
  const l=islands[id].letters[j.edition];
  if (task(id,j)==='read') {
    if (n!==0 && n!==1) return j;
    return change(j,{pick:n,help:n!==l.pick});
  }
  if (task(id,j)!=='count' || !l.numbers.includes(n)) return j;
  const t=current(j);
  return change(j,n===l.answer ? {pick:t.pick,amount:n,game:start(id,j.edition)}
    : {pick:t.pick,amount:n,help:true});
}

// No free strings or open-ended movement history. The album and both
// positions must agree, including after merging stamps from another device.
const only=(v:unknown,keys:string) => !!v && typeof v==='object' && !Array.isArray(v) &&
  Object.keys(v).every(k=>keys.split(' ').includes(k));
const list=(v:unknown,max:number) => Array.isArray(v) && v.length<=max && v.length===Object.keys(v).length;
const bit=(v:unknown) => v===0 || v===1;
function validateBoard(id:Writer,e:Edition,b:Board) {
  if (!b || b.kind!==id) return false;
  switch(b.kind) {
    case 'zig':return only(b,'kind path') && list(b.path,gates(e)) && b.path.every(bit);
    case 'flick': {
      if (!only(b,'kind at caught') || !Number.isInteger(b.at) || !list(b.caught,bows[e].length) ||
          new Set(b.caught).size!==b.caught.length || !b.caught.every(n=>bows[e].includes(n))) return false;
      const stops=new Set<number>([e?6:28]);
      for(const at of stops) for(let dir=0;dir<4;dir++) {
        const dest=glide(at,dir,e).at(-1);
        if(dest!==undefined) stops.add(dest);
      }
      return stops.has(b.at);
    }
    case 'rusty':return only(b,'kind rails ride') && typeof b.ride==='boolean' && list(b.rails,4) &&
      b.rails.length===4 && b.rails.every(n=>Number.isInteger(n) && n>=0 && n<4);
    case 'fern':return only(b,'kind lights') && list(b.lights,5) && b.lights.length===(e?3:5)
      && b.lights.every(v=>typeof v==='boolean');
  }
}

function validTurn(id:Writer,e:Edition,t:Turn) {
  if (!only(t,'pick amount game model help round moves played') || (t.pick!==undefined && !bit(t.pick)) ||
    [t.round,t.moves,t.played].some(v=>v!==undefined && (!Number.isSafeInteger(v) || v<0 || v>8640000000000000)) ||
    [t.model,t.help].some(v=>v!==undefined && typeof v!=='boolean')) return false;
  if (!t.game && (t.moves!==undefined || t.round!==undefined || t.played!==undefined)) return false;
  const l=islands[id].letters[e];
  if (t.pick!==l.pick) return t.amount===undefined && t.game===undefined;
  if (t.amount!==l.answer) return t.game===undefined && (t.amount===undefined || l.numbers.includes(t.amount));
  return !!t.game && validateBoard(id,e,t.game);
}

function passport(id:Writer) {
  const blank:Save={page:'',ts:0,fields:{book:{trail:{edition:0,first:{}},stamps:[]}}};
  function valid(raw:unknown):raw is Save {
    const v=raw as Save;
    if (!validPage(v) || !only(v,'page ts fields') || !only(v.fields,'book move') || !only(v.fields.book,'trail stamps')) return false;
    const {trail:j,stamps:s}=v.fields.book;
    if (!only(j,'edition first second') || !bit(j.edition) || !list(s,2) ||
        s.some(x=>x!=='first' && x!=='second') || new Set(s).size!==s.length) return false;
    if ((j.edition || j.second!==undefined || s.includes('second')) && !s.includes('first')) return false;
    for (const e of [0,1] as const) {
      const t=j[slot(e)];
      if (!e || t!==undefined) {
        if (!t || !validTurn(id,e,t)) return false;
        if (t.game && (t.round || complete(t.game,e)) && !s.includes(slot(e))) return false;
      }
    }
    return true;
  }
  const base=album<Journey,Stamp,'stamps'>(blank,'stamps',stamp,valid);
  // An offline hint can arrive after a whole game played elsewhere. Give
  // each letter its own position. Only a game action advances it. Starting
  // again is intentional and must beat the longer run it replaces.
  function move(save:Save,j:Journey,key:string,now:number) {
    const e=j.edition, before=save.fields.book.trail[slot(e)], next=current(j);
    if(next.game && JSON.stringify(before?.game)!==JSON.stringify(next.game)) {
      const replay=!!before?.game && complete(before.game,e);
      j=change(j,{...next,round:(before?.round??0)+Number(replay),
        moves:replay||!before?.game?0:(before.moves??0)+1,played:Math.max(save.ts+1,now)});
    }
    return base.move(save,j,key,now);
  }
  // Keep a different, unfinished letter from a second device when both
  // players use the same author's album. Never replace the open letter.
  function merge(a:Save,b:Save,previous?:string) {
    const result=base.merge(a,b,previous);
    const {book}=result.fields, j=book.trail;
    const source=(j===a.fields.book.trail?b:a).fields.book.trail;
    const key=slot(j.edition?0:1);
    if (source[key] && !Object.keys(j[key]??{}).length && Object.keys(source[key]).length) {
      return {...result,fields:{...result.fields,book:{...book,trail:{...j,[key]:source[key]}}}};
    }
    return result;
  }
  function restore(local:unknown,incoming:unknown) {
    if (!valid(incoming)) return local;
    return valid(local)?merge(local,incoming):incoming;
  }
  // File import and a stale local tab keep the current turn. Two synced
  // devices instead contribute their strongest turn on *each* letter.
  function reconcile(latest:unknown,other:unknown) {
    if (!valid(latest) || !valid(other)) return restore(latest,other);
    const result=base.merge(latest,other);
    const {book}=result.fields;
    const trail={...book.trail};
    for (const e of [0,1] as const) {
      const key=slot(e), a=trail[key], b=other.fields.book.trail[key];
      if (!b) continue;
      const rank=(t:Turn)=>{
        const g=t.game;
        const stage=g ? complete(g,e)?5:4 : t.amount!==undefined?3:t.pick===islands[id].letters[e].pick?2:t.pick!==undefined?1:0;
        const found=g?.kind==='zig'?g.path.length:g?.kind==='flick'?g.caught.length:0;
        return [t.round??0,stage,found,t.moves??0,t.played??0];
      };
      const left=rank(a??{}), right=rank(b);
      const diff=right.findIndex((n,i)=>n!==left[i]);
      if (!a || (diff>=0 && right[diff]>left[diff])) trail[key]=b;
    }
    return {...result,fields:{...result.fields,book:{...book,trail}}};
  }
  return {...base,move,merge,restore,reconcile};
}
export const replyKeys = {
  zig:'bookmark:reply-zig', flick:'bookmark:reply-flick',
  rusty:'bookmark:reply-rusty', fern:'bookmark:reply-fern',
} as const;
export const passports = {
  zig:passport('zig'),flick:passport('flick'),rusty:passport('rusty'),fern:passport('fern'),
};
