import { describe, expect, it } from 'vitest';
import { combine, differentArrangements, gameTime, project, questNames, type Board } from './questBoards';
import { sealAlbum } from './flight/sealSave';

const wrap = (fields:Board['fields'],ts=9):Board => ({ page:'',ts,fields });
const book = (contents:object) => wrap({book:contents});

describe('the family side quest copy', () => {
  it('distinguishes alternate layouts from extra flags and reordered places',()=>{
    const flags=(...places:string[])=>book({trail:{step:'flags',flags:places},parades:[]});
    const sun=flags('sunLeft','sunRight');
    expect(differentArrangements('flag',sun,flags('pearl','zip'))).toBe(true);
    expect(differentArrangements('flag',sun,flags('sunRight','sunLeft'))).toBe(false);
    expect(differentArrangements('flag',sun,flags('sunLeft'))).toBe(false);
    expect(differentArrangements('flag',sun,flags('sunLeft','sunRight','pearl'))).toBe(false);
  });
  it('a later example or hint does not steal the next turn from a second device',()=>{
    const first=wrap({move:'A',book:{trail:{pad:1,count:true}}},5);
    const hint=wrap({move:'B',book:{trail:{pad:1,count:false,hint:true}}},9);
    const move=wrap({move:'C',book:{trail:{pad:2}}},7);
    const shared={serial:JSON.stringify(first)};
    expect(gameTime(first)).toBe(5);
    expect(gameTime(hint,shared)).toBe(5);
    expect(gameTime(move,shared)).toBe(7);
    const receipt={serial:JSON.stringify(hint),played:5};
    expect(gameTime({...hint,ts:15},receipt)).toBe(5);
    expect(gameTime({...move,ts:2},receipt)).toBe(6);
  });
  it('keeps the list closed to lessons, free writing, settings and made-up islands', () => {
    expect(questNames.length).toBe(29);
    expect(new Set(questNames).size).toBe(29);
    for (const name of ['settings','today','lesson','reading-answer','arcade-reef-old','animal-test','story-answer','__proto__'])
      expect(project(name,sealAlbum.start)).toBeUndefined();
    expect(project('seal',{...sealAlbum.start,fields:{...sealAlbum.start.fields, draft:'free writing'}})).toBeUndefined();
    expect(project('airmail',wrap({tune:['mum','pip','a name']}))).toBeUndefined();
    expect(project('arcade-home',book({patches:[],stars:[],games:{
      tower:{game:'tower',round:0,step:0,x:0,y:0,facing:1,found:['draft'],secret:false,won:false},
    }}))).toBeUndefined();
  });

  it('only projects known fields from a file, even inside an existing game', () => {
    const turn = { episode:1, phase:'choose', at:7, sketches:[0,2] };
    expect(project('animal-gull',book({...turn,name:'private'}))).toEqual(book(turn));
    const mail = { next:1, packed:2, delivered:false, stamps:['reading'] };
    expect(project('airmail',wrap({ mail:{...mail,writing:'private'}, hint:'private' }))).toEqual(wrap({mail}));
    const trail = {step:'flags',flags:['speck']};
    expect(project('flag',book({trail:{...trail,note:'private'},parades:[],text:'private'})))
      .toEqual(book({trail,parades:[]}));
  });

  it('keeps a partial paper show and the first performance of each act without duplicates', () => {
    const current = book({ trail:{letter:'gulls',row:'B',crew:'seals',mark:'star',model:true},acts:[] });
    const other = book({ trail:{letter:'seals',row:'A',sent:true}, acts:[
      {letter:'seals',crew:'seals',mark:'sun',row:'A',sent:true},
      {letter:'gulls',crew:'seals',mark:'star',row:'B',sent:true},
    ] });
    const both = combine('seal',current,other);
    expect(both).toMatchObject({ fields:{book:{ trail:{sent:true,model:true,row:'B',letter:'gulls'},acts:expect.any(Array) }} });
    expect(sealAlbum.valid(both)).toBe(true);
    expect(combine('seal',both,other)).toEqual(both);
    expect(project('seal',both)).toEqual(both);
  });

  it('merges stamps and night discoveries but never sorts or splices a song', () => {
    const current = wrap({
      mail:{next:4,packed:3,delivered:false,stamps:['reading','story']},
      stars:{leg:'song',page:'flight',finished:[],drafts:{song:{light:4,plotting:true}}}, tune:['pip','pip','mum'],
    });
    const older = wrap({
      mail:{next:1,packed:0,delivered:false,stamps:['reading','math']},
      stars:{leg:'mist',page:'island',finished:['song','mist'],drafts:{tree:{light:2}}},tune:['mum','pip'],
    });
    const both = combine('airmail',current,older);
    expect(both.fields).toMatchObject({
      mail:{packed:3,stamps:['math','reading','story']}, tune:['pip','pip','mum'],
      stars:{leg:'song', finished:['song','mist'],drafts:{song:{light:4},tree:{light:2}}},
    });
    expect(combine('airmail',both,older)).toEqual(both);
    expect(project('airmail',both)).toEqual(both);
  });

  it('keeps the latest sketch, unfinished arcade climb, later rounds and earlier prizes', () => {
    const sketch = (sketches:number[]) => book({episode:0,phase:'read',at:2,sketches});
    expect(combine('animal-home',sketch([1,0]),sketch([3,1]))).toEqual(sketch([3,1,0]));
    const climb = {game:'tower',round:1,step:2,x:2,y:2,facing:-1,found:[],secret:true,won:false};
    const latest = book({games:{tower:climb},patches:['tower'],stars:['tower']});
    const early = book({games:{tower:{...climb,round:0,y:3,won:true}},patches:['jump'],stars:['maze']});
    const both = combine('arcade-reef',latest,early);
    expect(both).toEqual(book({games:{tower:climb},patches:['tower','jump'],stars:['tower','maze']}));
    expect(JSON.stringify(project('arcade-reef',both))).toBe(JSON.stringify(both));
    expect(combine('arcade-reef',both,early)).toEqual(both);
  });
});
