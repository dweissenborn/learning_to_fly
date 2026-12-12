import { validPage, type IslandSave } from './islandSave';
import { sealNotes, type Crew, type Mark, type NoteId } from './sealStory';

export const sealKey = 'bookmark:seal';
export const sealRows = {
  A: { windows:['star','sun','sun','sun','sun'], tickets:[[1,4],[4,5],[1,5]] },
  B: { windows:['sun','sun','sun','star','star','star','star','star'], tickets:[[5,8],[3,5],[3,8]] },
} as const;
export type Row = keyof typeof sealRows;
export type Ticket = 0 | 1 | 2;
export type SealTrail = {
  letter: NoteId; row: Row; crew?: Crew; mark?: Mark; ticket?: Ticket;
  help?: boolean; model?: boolean; sent?: boolean;
};
export type SealAct = Pick<SealTrail,'letter'|'row'|'sent'> & { crew: Crew; mark: Mark };
export type SealBook = { trail: SealTrail; acts: SealAct[] };
export type SealSave = IslandSave<SealBook>;
const start: SealSave = { page:'', ts:0, fields:{ book:{ trail:{ letter:'seals',row:'A' }, acts:[] } } };

export function requested({letter,crew}: SealTrail) {
  if (!crew) return;
  const { from,they } = sealNotes[letter];
  return crew !== from ? they : they === 'sun' ? 'star' : 'sun';
}

// A ticket opens a real group only when its whole matches this row.
export function opened({row,mark,ticket}: SealTrail): Mark | undefined {
  if (ticket === undefined) return mark;
  const { windows,tickets } = sealRows[row];
  const [part,whole] = tickets[ticket];
  if (whole !== windows.length) return;
  return windows.filter(m=>m==='sun').length === part ? 'sun' : 'star';
}
export function finished(t: SealTrail): SealAct | undefined {
  const {letter,row,crew,mark,sent} = t;
  if (crew && mark && t.ticket !== undefined && mark === requested(t) && mark === opened(t))
    return { letter,row,crew,mark,...(sent && { sent }) };
}
const sameAct = (a:SealAct,b:SealAct) => a.crew===b.crew && a.mark===b.mark;
const only = (v:unknown, keys:string[]) => !!v && typeof v==='object' && !Array.isArray(v) &&
  Object.keys(v).every(k=>keys.includes(k));
const common = ['letter','row','crew','mark','sent'];

function validTurn(t:SealTrail,act=false) {
  if (!only(t,act ? common : [...common,'ticket','help','model']) ||
      typeof t.letter!=='string' || !Object.hasOwn(sealNotes,t.letter) ||
      t.row!=='A' && t.row!=='B' ||
      t.crew!==undefined && t.crew!=='seals' && t.crew!=='gulls' ||
      t.mark!==undefined && (!t.crew || t.mark!=='sun' && t.mark!=='star') ||
      [t.sent,t.help,t.model].some(flag=>flag!==undefined && typeof flag!=='boolean')) return false;
  if (act) return !!t.crew && t.mark===requested(t);
  if (t.ticket!==undefined && t.ticket!==0 && t.ticket!==1 && t.ticket!==2) return false;
  if (t.help && !t.crew || (t.model || t.ticket!==undefined) && (!t.mark || t.mark!==requested(t))) return false;
  return true;
}
export function validSeal(v:unknown): v is SealSave {
  const s=v as SealSave;
  if (!validPage(s) || !only(s,['page','ts','fields']) || !only(s.fields,['move','book']) ||
      !only(s.fields.book,['trail','acts'])) return false;
  const { trail,acts }=s.fields.book;
  if (!validTurn(trail) || !Array.isArray(acts) || acts.length>4 || Object.keys(acts).length!==acts.length) return false;
  for (const [i,a] of acts.entries()) {
    if (!validTurn(a,true) || acts.some((b,j)=>j<i && sameAct(a,b))) return false;
  }
  const end=finished(trail);
  return !end || acts.some(a=>sameAct(a,end));
}

// Keep the first staging of each act, including its row and the letter that led there.
const moveId = (s:SealSave) => s.fields.move ?? (s===start ? '' : 'restored');
function move(current:SealSave, trail:SealTrail, id:string, now:number):SealSave {
  const {acts}=current.fields.book;
  const act=finished(trail);
  const book={trail,acts:act && !acts.some(a=>sameAct(a,act)) ? [...acts,act] : acts};
  return { page:'',ts:Math.max(current.ts+1,now),fields:{book,move:id} };
}
function merge(local:SealSave,next:SealSave,previous?:string):SealSave {
  // As on the other islands, only a turn following the current move can advance the player.
  const advance=previous===moveId(local) && next.ts>local.ts;
  const keep=advance ? next : local, other=(advance ? local : next).fields.book;
  const {trail,acts}=keep.fields.book;
  const extra=other.acts.filter(a=>!acts.some(b=>sameAct(a,b)));
  const sent=other.trail.sent && !trail.sent;
  if (!extra.length && !sent) return keep;
  const book={ trail:sent ? {...trail,sent:true} : trail, acts:[...acts,...extra] };
  return {...keep,fields:{...keep.fields,book}};
}
function restore(local:unknown,incoming:unknown) {
  if (!validSeal(incoming)) return local;
  return validSeal(local) ? merge(local,incoming) : incoming;
}
export const sealAlbum = { start, valid:validSeal, moveId, move, merge, restore };
