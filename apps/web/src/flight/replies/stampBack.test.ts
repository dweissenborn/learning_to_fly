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
  const clue=stampNote(shell,prize('zig'),start);
  expect(clue).toMatchObject({sender:'Zig’s clue',route:'On Ripple Island, try Echo cave.'});
  expect(stampNote(shell,prize('zig'),hopping(['map-reeds']))).toEqual(clue);
  expect(stampNote(shell,prize('zig'),hopping(['unknown-cave']))).toEqual(clue);
  expect(stampNote(shell,prize('zig',[]),hopping(['map-cave']))).toBeUndefined();
  expect(stampNote(beetle,prize('zig',first),hopping(['map-reeds']))).toBeUndefined();
  const book=hopping(['map-cave','map-reeds']);
  const before=structuredClone(book);
  expect(stampNote(shell,prize('zig'),book)?.question).toBe('Will the shell sing back?');
  expect(stampNote(beetle,prize('zig'),book)).toMatchObject({action:'Call the beetle'});
  expect(book).toEqual(before);
});

it('keeps Pip’s landing private until the rescue, including on imported boards',()=>{
  const stamp={id:'flick',e:0} as const;
  const visit=(raw:unknown)=>stampNote(stamp,prize('flick'),raw);
  const clue=visit(undefined);
  expect(clue).toMatchObject({sender:'Flick’s clue',route:'Fly the mail. Open Loop’s note. Try Shell on Sea bridge.'});
  expect(visit(flight(['song']))).toEqual(clue);
  expect(visit(flight(['mist','mist']))).toEqual(clue);
  expect(visit(hopping(['duet-cave']))).toEqual(clue);
  expect(visit(flight(['mist','song']))?.sender).toBe('Pip at Whalesong Island');
});

const places:[Writer,Edition,string][]=[
  ['zig',0,'cave'],['zig',1,'reeds'],['flick',0,'whalesong'],['flick',1,'cave'],
  ['rusty',0,'whalesong'],['rusty',1,'reeds'],['fern',0,'cave'],['fern',1,'whalesong'],
];
it.each(places)('gives %s stamp %i an invitation before the reply from %s',(id,e,shore)=>{
  expect(stampNote({id,e},prize(id,[]),undefined)).toBeUndefined();
  expect(stampNote({id,e},undefined,undefined)).toBeUndefined();
  const clue=stampNote({id,e},prize(id),undefined);
  expect(clue).toEqual({id,e,sender:expect.stringMatching(/’s clue$/),question:expect.stringMatching(/\?$/),
    route:expect.stringContaining(shore==='whalesong'?'Loop’s note':shore==='reeds'?'Reed band':'Echo cave')});
  const trip=shore==='whalesong'?flight(['song','mist']):hopping(['map-'+shore]);
  const note=stampNote({id,e},prize(id),trip);
  expect(note).toMatchObject({shore,question:expect.stringMatching(/\?$/),
    action:expect.stringMatching(/\S/),line:expect.stringMatching(/\S/)});
  expect(note).not.toHaveProperty('route');
});
