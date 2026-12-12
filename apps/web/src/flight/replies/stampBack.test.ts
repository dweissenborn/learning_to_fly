import { expect, it } from 'vitest';
import { start } from '../rippleSave';
import { stampNote } from './StampBack';
import { passports, type Stamp } from './passport';
import { type Edition, type Writer } from './letters';

const first=['first'] as Stamp[], both=['first','second'] as Stamp[];
function prize(id:Writer,stamps:Stamp[]=both) {
  const book=passports[id].start.fields.book;
  return {page:'',ts:5,fields:{book:{...book,stamps}}};
}
const flight=(finished:string[])=>({page:'',ts:6,fields:{stars:{leg:'song',page:'flight',finished,drafts:{}}}});
const hopping=(scenes:string[])=>({page:'',ts:5,fields:{book:{
  trail:{letter:'map',step:'hop',shore:'cave',pad:4},scenes,
}}});

it('waits for the actual shore and the right stamp even with a pending hop',()=>{
  const shell={id:'zig',e:0} as const, beetle={id:'zig',e:1} as const;
  expect(stampNote(shell,prize('zig'),start)).toBeUndefined();
  expect(stampNote(shell,prize('zig'),hopping(['map-reeds']))).toBeUndefined();
  expect(stampNote(shell,prize('zig'),hopping(['unknown-cave']))).toBeUndefined();
  expect(stampNote(shell,prize('zig',[]),hopping(['map-cave']))).toBeUndefined();
  expect(stampNote(beetle,prize('zig',first),hopping(['map-reeds']))).toBeUndefined();
  const book=hopping(['map-cave','map-reeds']);
  const before=structuredClone(book);
  expect(stampNote(shell,prize('zig'),book)?.question).toBe('Will the shell sing back?');
  expect(stampNote(beetle,prize('zig'),book)?.action).toBe('Call the beetle');
  expect(book).toEqual(before);
});

it('keeps Pip’s landing private until the rescue, including on imported boards',()=>{
  const stamp={id:'flick',e:0} as const;
  const visit=(raw:unknown)=>stampNote(stamp,prize('flick'),raw);
  expect(visit(undefined)).toBeUndefined();
  expect(visit(flight(['song']))).toBeUndefined();
  expect(visit(flight(['mist','mist']))).toBeUndefined();
  expect(visit(hopping(['duet-cave']))).toBeUndefined();
  expect(visit(flight(['mist','song']))?.sender).toBe('Pip at Whalesong Island');
});

const places:[Writer,Edition,string][]=[
  ['zig',0,'cave'],['zig',1,'reeds'],['flick',0,'whalesong'],['flick',1,'cave'],
  ['rusty',0,'whalesong'],['rusty',1,'reeds'],['fern',0,'cave'],['fern',1,'whalesong'],
];
it.each(places)('gives %s stamp %i just one note from %s',(id,e,shore)=>{
  const trip=shore==='whalesong'?flight(['song','mist']):hopping(['map-'+shore]);
  const note=stampNote({id,e},prize(id),trip);
  expect(note?.shore).toBe(shore);
  expect(note?.question).toMatch(/\?$/);
  expect(note?.action).toBeTruthy();
  expect(note?.line).toBeTruthy();
});
