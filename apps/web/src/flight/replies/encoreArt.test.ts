import { afterEach, expect, it, vi } from 'vitest';
import type { Pen } from '../../arcade/pixels';
import type { Parade } from '../flagPlay';
import { moonBridges } from '../moonStory';
import { drawFlagGuest, drawMoonGuest, type Guest, flagFinds, moonFinds } from './encoreArt';
import { writers } from './letters';
import * as stamps from './tokens';

afterEach(()=>vi.restoreAllMocks());

it.each([['arch',moonFinds],['parade',flagFinds]] as const)('gives every stamp a home and two distinct choices per %s',(_,places)=>{
  const found=new Set<string>();
  for(const list of Object.values(places)) {
    expect(new Set(list.map(g=>g.action)).size).toBe(2);
    expect(new Set(list.map(g=>g.line)).size).toBe(2);
    for(const {id,e} of list) found.add(id+e);
  }
  expect([...found].sort()).toEqual(writers.flatMap(id=>[id+0,id+1]).sort());
});

// Capture the drawing operations, including position and rotation. This
// checks each wave independently, even the player's choice of zero bats.
function poses(guests:Guest[],waves:number,draw:(p:Pen,g:Guest,n:number,t:number,c:boolean)=>void) {
  const actor=vi.spyOn(stamps,'token');
  const stills=new Set<string>();
  function frame(g:Guest,n:number,t:number,c:boolean) {
    const calls:string[]=[];
    let depth=0;
    const pen:Partial<Pen>={
      save(){depth++;}, restore(){depth--;},
      translate(x,y){calls.push('t'+x+','+y);}, scale(x,y){calls.push('s'+x+','+y);}, rotate(a){calls.push('r'+a);},
      fillRect(x,y,w,h) {
        if(![x,y,w,h].every(Number.isFinite) || w<0 || h<0) throw Error('Invalid rectangle');
        calls.push([x,y,w,h,this.fillStyle].join(','));
      },
    };
    actor.mockClear();
    draw(pen as Pen,g,n,t,c);
    expect(depth).toBe(0);
    expect(actor).toHaveBeenCalled();
    for(const [,who,which] of actor.mock.calls) expect([who,which]).toEqual([g.id,g.e]);
    return calls.join('|');
  }
  for(const g of guests) for(const c of [false,true]) for(let n=0;n<=waves;n++) {
    const still=frame(g,n,4,c);
    expect(still===frame(g,n,0,c)).toBe(false);
    expect(still===frame(g,n,4,c)).toBe(true);
    stills.add(still);
  }
  expect(stills.size).toBe(guests.length*2*(waves+1));
}

const shows=Object.values(moonBridges).flatMap(b=>Object.values(b.arches)).filter(s=>s!==null);
it.each(shows)('keeps every chosen wave visible with $encore and its visitors',({encore,hooks,filled})=>{
  poses(moonFinds[encore],hooks-filled,(p,g,n,t,c)=>drawMoonGuest(p,encore,n,g.id,g.e,t,c));
});
it.each(Object.keys(flagFinds) as Parade[])('stages the %s parade with both visitors in motion and at rest',show=>{
  poses(flagFinds[show],0,(p,g,_,t,c)=>drawFlagGuest(p,show,g.id,g.e,t,c));
});
