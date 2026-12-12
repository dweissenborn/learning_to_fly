import { afterEach, expect, it, vi } from 'vitest';
import { themes } from '../../arcade/draw';
import type { Pen } from '../../arcade/pixels';
import { islands } from './letters';
import * as stamps from './tokens';
import { drawWorkshop, workshopFinds } from './workshopArt';

afterEach(()=>vi.restoreAllMocks());

// One pin per board. Keep the Story workshop plans independent of the host.
const plans = [
  ['reef',2,'Spotted ray'], ['rail',4,'River boat'], ['star',3,'Moon crown'],
  ['cape',2,'Leaping fish'], ['nursery',3,'Waving worm'], ['fossil',4,'Spiral shell'],
] as const;

it.each(plans)('returns the right stamp to %s and keeps its %i boards', (port,count,prize)=>{
  const {id,e,line}=workshopFinds[port];
  expect(islands[id].letters[e].prize).toBe(prize);
  expect(line.trim()).toBeTruthy();
  // A passing train or cloud must not stand in for moving the actual find.
  if(port!=='star' && port!=='fossil') {
    vi.spyOn(themes[port==='nursery'?'australia':port],'sky').mockImplementation(()=>{});
  }
  const actor=vi.spyOn(stamps,'token');
  function frame(t:number,contrast:boolean) {
    const drawn:string[]=[];
    let depth=0, boards=0;
    const pen:Partial<Pen>={
      save(){depth++;}, restore(){depth--;},
      translate(x,y){drawn.push('move'+x+','+y);}, scale(x,y){drawn.push('scale'+x+','+y);},
      fillRect(x,y,w,h) {
        if(![x,y,w,h].every(Number.isFinite) || w<0 || h<0) throw Error('Invalid pixel rectangle');
        if(this.fillStyle==='#643755' && w===3 && h===3) boards++;
        drawn.push([x,y,w,h,this.fillStyle].join(','));
      },
    };
    actor.mockClear();
    drawWorkshop(pen as Pen,port,t,contrast);
    expect(depth).toBe(0);
    expect(boards).toBe(count);
    expect(actor.mock.calls.map(([,who,which])=>[who,which])).toEqual([[id,e]]);
    return drawn.join('|');
  }
  for(const contrast of [false,true]) {
    const still=frame(4,contrast);
    expect(frame(1,contrast)===still).toBe(false);
    expect(frame(4,contrast)===still).toBe(true);
  }
});
