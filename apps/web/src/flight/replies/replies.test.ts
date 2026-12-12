import { describe, expect, it } from 'vitest';
import { type Edition, invited, islands, showName, writers } from './letters';
import { type Journey, task, choose, current, passports, change, slot } from './passport';
import { complete, controls, describe as prompt, hintMove, play, start } from './play';

it('the audience follows the performance on either row and without a sent moon', () => {
  expect(writers.map(showName)).toEqual(['Sun slide','Achoo!','A sunny nest','A heart with wings']);
  for(const id of writers) expect(invited(islands[id].act)).toBe(id);
});

describe.each(writers)('%s receives two different requests',id=>{
  const rules=passports[id];
  const island=islands[id];
  it('requires an actual reading choice and a quantity before either game',()=>{
    let s=rules.start;
    expect(rules.valid(s)).toBe(true);
    const first=island.letters[0], second=island.letters[1];
    expect(first.choices[first.pick]).not.toBe(second.choices[second.pick]);
    expect(first.answer).not.toBe(second.answer);
    for (const e of [0,1] as const) {
      const l=island.letters[e];
      const save=(j:Journey) => {
        const next=rules.move(s,j,crypto.randomUUID(),9);
        expect(rules.valid(next)).toBe(true);
        s=rules.merge(s,next,rules.moveId(s));
        return s.fields.book.trail;
      };
      const j=save({...s.fields.book.trail,edition:e});
      const miss=save(choose(id,j,1-l.pick));
      expect(task(id,miss)).toBe('read');
      expect(choose(id,miss,l.answer)).toBe(miss);
      const count=save(choose(id,miss,l.pick));
      for(const n of l.numbers.filter(n=>n!==l.answer)) {
        const wrong=save(choose(id,count,n));
        expect(task(id,wrong)).toBe('count');
        expect(current(wrong).game).toBeUndefined();
      }
      let run=save(choose(id,count,l.answer));
      expect(task(id,run)).toBe('game');
      const firstMove=s;
      for(let n=0;n<25 && task(id,run)!=='prize';n++){
        const t=current(run), b=t.game!;
        run=save(change(run,{...t,game:play(b,e,hintMove(b,e))}));
      }
      expect(task(id,run)).toBe('prize');
      expect(s.fields.book.stamps).toEqual(e?['first','second']:['first']);
      expect(rules.merge(s,firstMove,crypto.randomUUID())).toBe(s);
      expect(rules.restore(s,firstMove)).toBe(s);
      expect(rules.restore(s,s)).toBe(s);
      expect(rules.valid({...s,fields:{book:{...s.fields.book,stamps:[]}}})).toBe(false);
      const replay=save(change(run,{...current(run),game:start(id,e)}));
      expect(task(id,replay)).toBe('game');
      expect(s.fields.book.stamps).toContain(slot(e));
    }
    expect(s.fields.book.trail.first.game).toEqual(start(id,0));
    expect(s.fields.book.trail.second?.game).toEqual(start(id,1));
  });

  it('does not export injected fields, unattested prizes, bad turns or arbitrary arrays',()=>{
    const book=(first:unknown,stamps:string[]=[])=>({page:'',ts:3,fields:{book:{trail:{first,edition:0},stamps}}});
    const l=island.letters[0];
    const turn={pick:l.pick,amount:l.answer,game:start(id,0)};
    expect(rules.valid(book(turn))).toBe(true);
    for (const raw of [null,{},book(null),book(0),book({},['second']),book({},['private']),
      book({amount:l.answer}),book({...turn,amount:44}),book({...turn,pick:1-l.pick}),
      book({...turn,draft:'writing'}),book({...turn,game:{...turn.game,photo:'not a game'}}),
      book({...turn,game:start(id==='zig'?'fern':'zig',0)}),book({...turn,game:{kind:id,path:[8],rails:['x']}})])
      expect(rules.valid(raw)).toBe(false);
  });

  for (const e of [0,1] as Edition[]) it('a free hint can finish from every reachable position on letter '+(e+1),()=>{
    const queue=[start(id,e)];
    const seen=new Set();
    for(const board of queue){
      const key=JSON.stringify(board);
      if(seen.has(key)) continue;
      seen.add(key);
      if(complete(board,e)) continue;
      const buttons=controls(board);
      for(const n of buttons.keys()) queue.push(play(board,e,n));
      let b=board;
      for(let depth=0;depth<28 && !complete(b,e);depth++){
        const step=hintMove(b,e);
        if (!buttons[step] || /undefined|NaN/.test(JSON.stringify(prompt(b,e)))) throw new Error(key);
        b=play(b,e,step);
      }
      if(!complete(b,e)) throw new Error('Stuck on '+key);
    }
    expect(seen.size).toBeGreaterThan(3);
  });
});

it('a late hint, two different letters, and a short intentional replay survive either sync order',()=>{
  const r=passports.zig;
  let tick=20;
  type Save=typeof r.start;
  function step(s:Save,next:Journey) {
    const moved=r.move(s,next,crypto.randomUUID(),++tick);
    expect(r.valid(moved)).toBe(true);
    return moved;
  }
  const set=(s:Save,j:Journey,game:ReturnType<typeof start>)=>{
    const l=islands.zig.letters[j.edition];
    return step(s,change(j,{pick:l.pick,amount:l.answer,game}));
  };
  const tap=(s:Save,n:number)=>{
    const j=s.fields.book.trail;
    return set(s,j,play(current(j).game!,j.edition,n));
  };
  const open=(s:Save,e:Edition)=>set(s,{...s.fields.book.trail,edition:e},start('zig',e));
  const first=[1,0,0,1,0,1,1,0,1].reduce(tap,open(r.start,0));
  const shared=tap(open(first,1),0);
  const advanced=[1,1,0].reduce(tap,shared);
  const won=[1,1].reduce(tap,advanced);
  const again=tap(open(won,1),1);
  const firstAgain=tap(open(shared,0),1);
  const j=shared.fields.book.trail;
  const hint=step(shared,change(j,{...current(j),help:true}));
  function both(a:Save,b:Save) {
    const left=r.reconcile(a,b),right=r.reconcile(b,a);
    if(!r.valid(left) || !r.valid(right)) throw Error('Invalid merged turn');
    for(const k of ['first','second'] as const) expect(left.fields.book.trail[k]).toEqual(right.fields.book.trail[k]);
    return left.fields.book;
  }
  expect(both(hint,advanced).trail.second!.game).toEqual({kind:'zig',path:[0,1,1,0]});
  expect(both(won,again).trail.second!.game).toEqual({kind:'zig',path:[1]});
  expect(both(hint,again).stamps).toEqual(['first','second']);
  const joined=both(firstAgain,again);
  expect(joined.trail.first).toEqual(firstAgain.fields.book.trail.first);
  expect(joined.trail.second).toEqual(again.fields.book.trail.second);
});
