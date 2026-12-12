import { afterEach, expect, it, vi } from 'vitest';
import type { Pen } from '../../arcade/pixels';
import { shores } from '../rippleStory';
import { writers } from './letters';
import { drawSeaGuest, seaFinds } from './seaGuests';
import * as stamps from './tokens';

afterEach(()=>vi.restoreAllMocks());

it('offers distinct visits on the two real shores and at Whalesong, one per earned stamp',()=>{
  expect(Object.keys(seaFinds).sort()).toEqual([...Object.keys(shores),'whalesong'].sort());
  const all=Object.values(seaFinds).flat();
  expect(all.map(({id,e})=>id+e).sort()).toEqual(writers.flatMap(id=>[id+0,id+1]).sort());
  for(const list of Object.values(seaFinds)) {
    expect(new Set(list.map(v=>v.id)).size).toBeGreaterThanOrEqual(2);
    expect(new Set(list.map(v=>v.action)).size).toBe(list.length);
  }
});

it.each(Object.entries(seaFinds))('shows the right guest in motion and at rest at %s',(shore,list)=>{
  const stamp=vi.spyOn(stamps,'token');
  const poses=new Set<string>();
  for(const {id,e} of list) {
    function paint(t:number,contrast:boolean) {
      let depth=0;
      const calls:string[]=[];
      const pen:Partial<Pen>={
        save(){depth++;}, restore(){depth--;},
        translate(x,y){calls.push('move'+x+','+y);}, scale(x,y){calls.push('scale'+x+','+y);},
        fillRect(x,y,w,h) {
          if(![x,y,w,h].every(Number.isFinite) || w<0 || h<0) throw Error('Invalid rectangle');
          calls.push([x,y,w,h,this.fillStyle].join(','));
        },
      };
      stamp.mockClear();
      drawSeaGuest(pen as Pen,shore,id,e,t,contrast);
      expect(depth).toBe(0);
      // The cave heart and its reflected twin come from the same stamp.
      expect(stamp).toHaveBeenCalledTimes(shore==='cave'&&id==='fern'?2:1);
      for(const [,who,which] of stamp.mock.calls) expect([who,which]).toEqual([id,e]);
      return calls.join('|');
    }
    for(const contrast of [false,true]) {
      const still=paint(4,contrast);
      expect(paint(0,contrast)===still).toBe(false);
      expect(paint(4,contrast)===still).toBe(true);
      poses.add(still);
    }
  }
  expect(poses.size).toBe(2*list.length);
});
