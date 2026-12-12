import { afterEach, expect, it, vi } from 'vitest';
import { themes } from '../../arcade/draw';
import { harbours } from '../../arcade/games';
import type { Pen } from '../../arcade/pixels';
import { captionFor, drawReturn, portsFor } from './homecoming';
import * as scenery from './land';
import { islands, writers, type Edition, type Writer } from './letters';
import * as art from './tokens';

afterEach(()=>vi.restoreAllMocks());

it('sends each stamp to Milo, its writer and one other harbour',()=>{
  const ports=writers.flatMap(portsFor);
  expect([...new Set(ports)].sort()).toEqual([...harbours].sort());
  for(const id of writers) {
    const [home,writer,host]=portsFor(id);
    expect(home).toBe('home');
    expect(writer).toBe(islands[id].port);
    expect(ports.filter(port=>port===host)).toHaveLength(1);
  }
});

// Hold the sky still so a drifting cloud cannot make two acts look different.
function drawing(draw:(pen:Pen)=>void) {
  const calls:string[]=[];
  let depth=0;
  const pen:Partial<Pen>={
    save(){ depth++; }, restore(){ depth--; },
    translate(x,y){ calls.push('T'+x+','+y); },
    scale(x,y){ calls.push('S'+x+','+y); },
    rotate(a){ calls.push('R'+a); },
    fillRect(x,y,w,h) {
      if(![x,y,w,h].every(Number.isFinite) || w<0 || h<0) throw new Error('Invalid pixel rectangle');
      calls.push([x,y,w,h,this.fillStyle].join(','));
    },
  };
  draw(pen as Pen);
  expect(depth).toBe(0);
  return calls.join('|');
}

function render(port:string,id:Writer,e:Edition,t:number,contrast:boolean) {
  return drawing(p=>drawReturn(p,port,id,e,t,contrast));
}

it('keeps the prize out of the preview, then shows it on the island and on a stamp',()=>{
  const prize=vi.spyOn(art,'token');
  for(const id of writers) {
    vi.spyOn(themes[islands[id].port],'sky').mockImplementation(()=>{});
    for(const e of [0,1] as const) {
      prize.mockClear();
      drawing(p=>scenery.land(p,id,e,4));
      expect(prize).not.toHaveBeenCalled();
      drawing(p=>scenery.land(p,id,e,4,true));
      expect(prize.mock.calls.map(([,who,which])=>[who,which])).toEqual([[id,e],[id,e]]);
    }
  }
});

it.each(writers)('keeps both %s stamps and their actors visible in the final pose',id=>{
  const stamps=vi.spyOn(art,'token');
  for(const port of portsFor(id)) {
    const theme=themes[port];
    vi.spyOn(theme,'sky').mockImplementation(()=>{});
    const friend=vi.spyOn(theme,'hero');
    expect(captionFor(port,id,0)).not.toBe(captionFor(port,id,1));
    for(const contrast of [false,true]) {
      const frames=([0,1] as const).map(e=>{
        stamps.mockClear(); friend.mockClear();
        const still=render(port,id,e,4,contrast);
        expect(friend).toHaveBeenCalled();
        expect(stamps).toHaveBeenCalled();
        for(const [,who,which] of stamps.mock.calls) expect([who,which]).toEqual([id,e]);
        expect(still===render(port,id,e,1,contrast)).toBe(false);
        expect(still===render(port,id,e,4,contrast)).toBe(true);
        return still;
      });
      expect(frames[0]===frames[1]).toBe(false);
    }
  }
});

it('brings back every bow in the right pattern and two ants per car',()=>{
  const bows=vi.spyOn(scenery,'bow'), ants=vi.spyOn(scenery,'ant');
  for(const e of [0,1] as const) for(const time of [0,1.5,4]) {
    bows.mockClear(); ants.mockClear();
    render('cape','flick',e,time,false);
    expect(bows.mock.calls.map(call=>call[3])).toEqual(Array(e?7:6).fill(e));
    render('rail','rusty',e,time,false);
    expect(ants).toHaveBeenCalledTimes(e?8:6);
  }
});
