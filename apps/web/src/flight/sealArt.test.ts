import { expect, it } from 'vitest';
import type { Pen } from '../arcade/pixels';
import { drawSeal, drawSkip } from './sealArt';
import { sealAct, sealNotes, type Mark } from './sealStory';

const rows: Mark[][] = [
  ['star','sun','sun','sun','sun'],
  ['sun','sun','sun','star','star','star','star','star'],
];

// Check the actual mirrored sprites, including their edges, without a DOM or PNG snapshot.
function render(draw: (p: Pen) => void, stamp = false) {
  const [width,height] = stamp ? [24,24] : [256,144];
  const stack: number[][] = [];
  const rail: string[] = [], stage: string[] = [];
  let x=0, y=0, sx=1, sy=1;
  const pen: Partial<Pen> = {
    save() { stack.push([x,y,sx,sy]); },
    restore() { [x,y,sx,sy]=stack.pop()!; },
    translate(a,b) { x+=a*sx; y+=b*sy; },
    scale(a,b) { sx*=a; sy*=b; },
    fillRect(a,b,w,h) {
      const left=x+sx*(sx<0?a+w:a), top=y+sy*b;
      const right=left+Math.abs(sx)*w, bottom=top+sy*h;
      if (!(left>=0 && left<=right && right<=width && top>=0 && top<=bottom && bottom<=height))
        throw new Error(`Out of frame at ${left},${top} to ${right},${bottom}`);
      if (top<=5 && bottom>5) for(let i=left;i<right;i++) rail[i]=String(this.fillStyle);
      if (stamp || top>=34) stage.push(`${left} ${top} ${right} ${bottom} ${this.fillStyle}`);
    },
  };
  draw(pen as Pen);
  expect(stack).toHaveLength(0);
  return { rail, scene:stage.join('|') };
}

it('opens just the requested windows in the preview and still ending, with four distinct acts', () => {
  expect(render(drawSkip,true).scene.length).toBeGreaterThan(0);
  for (const windows of rows) for (const contrast of [false,true]) {
    const endings=new Set<string>();
    const neutral=render(p=>drawSeal(p,{windows},4,contrast));
    for (const crew of ['seals','gulls'] as const) for (const open of ['sun','star'] as const) {
      const stage={windows,crew,open};
      const preview=render(p=>drawSeal(p,stage,4,contrast));
      const frame=(t:number)=>render(p=>drawSeal(p,{...stage,show:true},t,contrast));
      const still=frame(4);
      const step=windows.length===5?34:27;
      expect(windows.map((_,i)=>{
        const x=Math.round(128+step*(i-(windows.length-1)/2));
        return neutral.rail[x]!==still.rail[x];
      })).toEqual(windows.map(mark=>mark===open));
      expect(still.rail).toEqual(preview.rail);
      expect(still.scene===preview.scene).toBe(false);
      expect(still.scene===frame(1.5).scene).toBe(false);
      expect(still.scene===frame(4).scene).toBe(true);
      endings.add(still.scene);
    }
    expect(endings.size).toBe(4);
  }
});

it('lets each writer ask for either act without changing the meaning of “they”', () => {
  const notes=Object.values(sealNotes);
  for (const crew of ['seals','gulls'] as const) {
    expect(notes.filter(note=>note.from===crew).map(note=>note.they).sort()).toEqual(['star','sun']);
    expect(sealAct(crew,'star').result).not.toBe(sealAct(crew,'sun').result);
  }
  for (const {text,they} of notes) expect(text).toMatch(new RegExp('They want (the )?'+they+'s'));
});

it('flies the letter below the windows and leaves exactly the stamped still moon', () => {
  for (const windows of rows) {
    const draw = (t:number,delivering:boolean) => render(p=>drawSeal(p,{windows,sent:true,delivering},t,false));
    for (let i=0;i<28;i++) {
      const frame = draw(i/16,true);
      const still = draw(i/16,false);
      expect(frame.rail).toEqual(still.rail);
      expect(frame.scene===still.scene).toBe(false);
    }
    expect(draw(4,true).scene===draw(4,false).scene).toBe(true);
  }
});
