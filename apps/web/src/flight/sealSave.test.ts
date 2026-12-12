import { expect, it } from 'vitest';
import { finished, opened, requested, sealAlbum, sealRows, validSeal,
  type SealSave, type SealTrail } from './sealSave';
import { sealNotes, type NoteId } from './sealStory';

const { start, move, merge, restore }=sealAlbum;
const turn:SealTrail={letter:'seals',row:'A',crew:'seals',mark:'sun',ticket:1};
const advance=(trail:SealTrail,from=start)=>move(from,trail,crypto.randomUUID(),123);

it('gives each pair exactly one ticket for every letter and either printed row',()=>{
  let latest=start;
  for(const letter of Object.keys(sealNotes) as NoteId[]) for(const crew of ['seals','gulls'] as const)
    for(const row of ['A','B'] as const) {
      const answer=requested({letter,row,crew});
      const other=answer==='sun'?'star':'sun';
      expect(validSeal(advance({letter,row,crew,mark:other}))).toBe(true);
      expect(validSeal(advance({letter,row,crew,mark:other,ticket:0}))).toBe(false);
      const windows=sealRows[row].windows;
      const n=windows.filter(s=>s===answer).length;
      const outcomes=[];
      for(const ticket of [0,1,2] as const) {
        const t={letter,row,crew,mark:answer,ticket};
        latest=advance(t,latest);
        expect(validSeal(latest)).toBe(true);
        outcomes.push(opened(t));
        const [top,bottom]=sealRows[row].tickets[ticket];
        expect(!!finished(t)).toBe(top===n && bottom===windows.length);
      }
      expect(new Set(outcomes)).toEqual(new Set([undefined,'sun','star']));
    }
  expect(latest.fields.book.acts).toHaveLength(4);
  expect(latest.fields.book.acts[0]).toEqual({letter:'seals',row:'A',crew:'seals',mark:'sun'});
});

it('merges the other act and paper copy without replacing a partial turn or losing a first performance',()=>{
  const saved=advance(turn);
  const same=advance({...turn,row:'B',ticket:2},saved);
  expect(same.fields.book.acts).toEqual(saved.fields.book.acts);
  const local=advance({...turn,ticket:0,help:true,model:true},saved);
  const remote=advance({...turn,crew:'gulls',mark:'star',ticket:2,sent:true});
  const joined=merge(local,remote,'');
  expect(joined.fields.book.trail).toEqual({...local.fields.book.trail,sent:true});
  expect(joined.fields.book.acts).toHaveLength(2);
  expect(restore(local,remote)).toEqual(joined);
  expect(restore(joined,remote)).toBe(joined);
  expect(merge(saved,local,sealAlbum.moveId(saved))).toBe(local);
  expect(restore({},saved)).toBe(saved);
});

it('refuses unknown fields and impossible or duplicated acts anywhere in a backup',()=>{
  const saved=advance(turn);
  const bad=(edit:(v:SealSave)=>void)=>{
    const copy=structuredClone(saved);
    edit(copy);
    expect(validSeal(copy)).toBe(false);
    expect(restore(saved,copy)).toBe(saved);
  };
  const levels: ((s:SealSave)=>object)[]=[s=>s,s=>s.fields,s=>s.fields.book,s=>s.fields.book.trail,s=>s.fields.book.acts[0]];
  for(const get of levels)
    bad(s=>Object.assign(get(s),{extra:'unrecognised'}));
  bad(s=>{s.fields.book.acts=[];});
  bad(s=>s.fields.book.acts.push(s.fields.book.acts[0]));
  bad(s=>{s.fields.book.acts[0].mark='star';});
  bad(s=>{delete s.fields.book.trail.crew;});
  for(const patch of [{ticket:3},{ticket:'1'},{row:'Z'},{letter:'constructor'},{model:'yes'},{sent:'yes'},{mark:'moon'}])
    bad(s=>Object.assign(s.fields.book.trail,patch));
  for(const value of [undefined,null,{},'skip',[],{...saved,fields:null}]) expect(validSeal(value)).toBe(false);
});
