import { type Game, type Run, type Point, cell, hidden, instruction, ladders, open, order, parcel, trail } from './games';
import { type Pen, type Pose, rect, sprite, type Theme } from './pixels';
import { home } from './home';
import { gull } from './gull';
import { reef } from './reef';
import { airfield } from './airfield';
import { australia } from './australia';
import { cape, fossil, rail, star } from './wildHarbours';

export const themes: Record<string, Theme> = { home, gull, reef, airfield, australia, cape, fossil, rail, star };
const ink = '#19213f', paper = '#fff6cf', sun = '#ffcc46', honey = '#df7138', ice = '#60f6df';
const colors = { k:ink, w:paper, y:sun, o:honey, b:'#e5574e', p:'#ff9291', r:'#913952', g:'#57ce70', e:'#247872', l:'#c5ff80', a:ice };
const icons: Record<string, string[]> = {
  shells: [
    '....kkkkk....','..kkppwppkk..','.kpwppwppwpk.','kpwpwpwpwpwpk','kwppwpwpwppwk','kpppwpwpwpppk',
    'kpwrpwppprwpk','.kprpwpwprpk.','..kprppprpk..','...krrrrrk...','..kpwwwwwpk..','..kkkkkkkkk..',
  ],
  leaves: [
    '..........kk.','......kkkkgk.','....kklllgwk.','...klllgwggek','..klgggwggek.','.klggewgggek.',
    '.kgggwgeeek..','.kegweeeek...','..kwekkkk....','.kwkk........','kwk..........','.k...........',
  ],
  berries: [
    '....kk..kkkk.','....kekkgllk.','.....keggek..','....kkekkk...','..kkpbkbbkk..','.kpwwbbbbbpk.',
    '.kwwbbbbbbbk.','.kpbbbbbbbbrk','.kbbbbbbbbrrk','..kbbbbbrrrk.','...kkrrrrkk..','.....kkkk....',
  ],
  post: [
    '....kkkkkkkkk....','..kkpppppppppkk..','.kppbbbbbbbbbbbk.','.kpbbbbbbbbbbbbk.','.kbbbbbbbbbbbbbk.',
    '.kbkkkkkkkkkkkbk.','.kbkwwwwwwwwwkbk.','.krkkkkkkkkkkkrk.','.krbbbbbbbbbbrrk.',
    '.krbwwwwwwwwbbrk.','.krrbbwwwwbbrrrk.','.kkkkkkkkkkkkkkk.','....krrrrrrrk....','....kkkkkkkkk....',
  ],
  star: [
    '.....k.....','....kwk....','....kyk....','kkkkkykkkkk','kwyyyyyyyok','.kyyyyyyyk.','..kyyyyok..',
    '..kyyyyok..','.kyyokyyok.','.kyok.kyok.','.kkk...kkk.',
  ],
  bell: [
    '.....kkk.....','....kyoyk....','...kkkkkkk...','..kywwyyook..','.kywwyyyyook.','.kywyyyyyyok.',
    '.kywyyyyyyok.','.kyyyyyyyyok.','kyyyyyyyyyyok','kwwyyyyyyyyok','koooooooooook','kkkkkkkkkkkkk','.....kok.....','.....kkk.....',
  ],
  kite: [
    '....kkk....','...kpwyk...','..kppwyyk..','.kpppwyyyk.','kppppwyyyyk','kwwwwwwwwwk','.kaaaawbbk.',
    '.kaaaawbbk.','..kaaawbk..','...kaawk...','....kwk....','.....k.....','.....kk....','....kaa....','.....k.....',
  ],
};
function icon(p: Pen, name: string, x: number, y: number, scale = 1) {
  const art = icons[name];
  p.save();
  p.translate(Math.round(x),Math.round(y));
  p.scale(scale,scale);
  sprite(p,-Math.floor(art[0].length/2),-Math.floor(art.length/2),art,colors);
  p.restore();
}
const digits = ['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001',
  '111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
export function number(p: Pen, n: number, x: number, y: number, color: string) {
  const s = String(n);
  [...s].forEach((c,i) => [...digits[+c]].forEach((bit,j) => {
    if (bit === '1') rect(p, x - (s.length === 1 ? 3 : 7) + i*8 + 2*(j%3), y-5+Math.floor(j/3)*2,2,2,color);
  }));
}
function spark(p: Pen, x: number,y: number, n: number) {
  rect(p,x-n,y,1+n*2,1,sun); rect(p,x,y-n,1,1+n*2,paper);
}

function ledge(p: Pen, x: number, y: number, w: number, theme: Theme) {
  const [light, grass, soil, edge] = theme.turf;
  rect(p,x+1,y,w-2,11,ink); rect(p,x,y+1,w,7,ink);
  rect(p,x+2,y+3,w-4,7,edge); rect(p,x+2,y+3,w-4,5,soil);
  for (let i = 3; i < w-7; i += 8) {
    rect(p,x+i,y+5+(i%3),3,2,edge);
    rect(p,x+i+2,y+8,4,1,soil);
  }
  rect(p,x+1,y+1,w-2,3,grass); rect(p,x+2,y+1,w-4,1,light);
  for (let i = 2; i < w-4; i+=5) rect(p,x+i,y+3,3,1+(i%3),grass);
}

export function foot(game: Game, pos: Point): Point {
  if (game === 'maze') return { x: 24 + pos.x*26, y: 36 + pos.y*23 };
  // A resting sprite must leave the entire sign visible beside each ladder.
  if (game === 'tower') return { x: [29,62,104,128,152,194,227][pos.x], y: 132 - pos.y*32 };
  return { x: 16 + pos.x*36, y: [110,92,107,84,105,96,80,103,88,105,91][pos.x] };
}
const clamp = (n: number, max = 1) => Math.min(max,Math.max(0,n));
// Keep all six possible landings on screen, even when turning around.
export const cam = (run: Run) => run.game === 'jump' ? clamp(foot(run.game,run).x-128,136) : 0;
const signX = (col: number) => foot('tower',{ x:col,y:0 }).x + (col === 1 ? 20 : -20);
export function tileAt(run: Run, x: number, y: number): Point {
  if (run.game === 'maze') return { x: Math.round((x-24)/26), y: Math.round((y-27)/23) };
  if (run.game === 'tower') {
    const sign = [1,5].find(col => Math.abs(signX(col)-x) <= 11);
    return { x: sign ?? Math.round((x-29)/33), y: run.y };
  }
  return { x: Math.round((x+cam(run)-16)/36), y: 0 };
}

// The picture is larger than its targets. Empty sky is a safe place to tap.
export function targetAt(run: Run, x: number, y: number, pan: number) {
  const spot = tileAt(run,x + pan - cam(run),y);
  if (run.game === 'jump') {
    if (spot.x < 0 || spot.x > 10 || spot.x === run.x) return;
    const floor = foot('jump',spot).y;
    if (y < floor-33 || y > floor+29) return;
  } else if (run.game === 'tower') {
    const floor = foot('tower',run).y;
    if (y < floor-34 || y > floor+10) return;
  }
  return spot;
}

function maze(p: Pen, id: string, run: Run, time: number, hint: boolean) {
  const { rows,item,spare,total } = order(id,run.round);
  const route = new Set(hint ? instruction(run,id).path?.map(cell) : []);
  const glow = Math.round(Math.sin(time*4));
  // Rounded stepping stones with bridges. A missing stone leaves open sky.
  rows.forEach((row, r) => [...row].forEach((mark,c) => {
    if (mark === '#') return;
    const { x, y: bottom } = foot('maze',{ x:c, y:r }), y = bottom-9;
    const east = open(rows,c+1,r), south = open(rows,c,r+1);
    rect(p,x-11,y-9,east ? 26 : 22,south ? 23 : 19,ink);
    rect(p,x-9,y-10,18,21,ink);
    if (east) rect(p,x+7,y-6,13,13,'#54578a');
    if (south) rect(p,x-6,y+6,13,12,'#54578a');
    rect(p,x-10,y-8,east ? 26 : 20,16,'#3a4574');
    rect(p,x-8,y-9,16,south ? 23 : 18,'#3a4574');
    rect(p,x-9,y-8,east ? 25 : 16,1,'#6979a4');
    if (!south) rect(p,x-9,y+8,18,1,'#785786');
  }));
  rows.forEach((row,r) => [...row].forEach((mark,c) => {
    if (mark === '#') return;
    const { x, y } = foot('maze',{ x:c, y:r }), spot = r*9+c;
    const target = parcel(mark,total);
    if (route.has(spot)) {
      rect(p,x-9,y-2,18,2,ice);
      rect(p,x-2,y-10,4,4,paper);
    } else if (!target) rect(p,x-1,y-9,2,2,'#909acc');
    if (mark === 'P') {
      icon(p,'post',x,y-9);
      if (run.found.length === total) spark(p,x,y-22+glow,3);
    }
    if (mark === '*' && !run.secret) icon(p,'star',x,y-9+glow);
    if (+mark && !run.found.includes(spot)) icon(p,target ? item : spare,x,y-9+Math.round(Math.sin(time*3+spot)));
  }));
}

function tower(p: Pen, id: string, run: Run, time: number, hint: boolean) {
  const theme = themes[id];
  for (let level = 0; level < 4; level++) {
    const { y } = foot('tower',{ x:0,y:level });
    ledge(p,13,y,230,theme);
    if (level === 3) continue;
    const signs = ladders(id,run.round,level);
    for (const col of [1,5]) {
      const { x } = foot('tower',{ x:col,y:level });
      rect(p,x-8,y-29,17,29,ink);
      for (const dx of [-7,5]) {
        rect(p,x+dx,y-29,3,29,honey); rect(p,x+dx,y-29,1,29,sun);
      }
      for (let j = 0; j < 5; j++) rect(p,x-5,y-3-j*5,11,2,paper);
      if (run.y !== level) continue;
      const sx = signX(col);
      const correct = col === signs.x;
      rect(p,sx-10,y-22,21,19,ink); rect(p,sx-8,y-20,17,15,hint && correct ? ice : sun);
      const mark = correct ? signs.answer : signs.other;
      if (typeof mark === 'number') number(p,mark,sx,y-12,ink);
      else icon(p,mark,sx,y-13);
      if (correct && hint) spark(p,x,y-18,4);
    }
    if (!run.secret && level === run.y) icon(p,'star',foot('tower',{ x:signs.star,y:level }).x,y-9+Math.round(Math.cos(time*5)));
    for (const j of [0,2,4,6]) if (level !== run.y || j !== signs.star) {
      const px = 24 + j*33;
      rect(p,px,y-4,2,4,theme.turf[1]); rect(p,px-1,y-5,4,2,level%2 ? paper : sun);
    }
  }
  rect(p,127,0,2,13,ink); icon(p,'bell',128,18);
}

function islands(p: Pen, id: string, run: Run, time: number, pan: number, hint: boolean) {
  const course = trail(id,run.round);
  for (let i=0;i<=10;i++) {
    const { x: wx, y } = foot('jump',{ x:i,y:0 }), x = wx-pan;
    if (x < -24 || x > 280) continue;
    ledge(p,x-16,y,32,themes[id]);
    rect(p,x-12,y+8,24,18,ink);
    number(p,i,x,y+17,hint && i === course[run.step+1] ? ice : paper);
    if (!run.secret && i === hidden(id,run.round)) icon(p,'star',x,y-10+Math.round(Math.sin(4*time)));
    if (hint && i === course[run.step+1]) {
      icon(p,'kite',x,y-21+Math.round(2*Math.sin(4*time)));
      rect(p,x-13,y+1,26,3,ice);
    }
  }
  for (let i=0; i<run.step; i++) {
    const x = 24+i*21, y = 15+Math.round(2*Math.sin(time*3+i));
    for (let j=0; j<14; j++) rect(p,x+Math.sin(time*3+j/4)*j*.3,y+8+j,1,1,paper);
    icon(p,'kite',x,y);
  }
}

function celebrate(p: Pen, id: string, run: Run, t: number) {
  const theme = themes[id], frame = Math.floor(t*8);
  if (run.game === 'maze') {
    const { total,item } = order(id,run.round);
    theme.delivery(p,t,total,(x,y,size) => icon(p,item,x,y,size));
    return;
  }
  function friend(x: number, feet: number) {
    p.save();
    p.translate(Math.round(x),Math.round(feet)); p.scale(3,3);
    theme.hero(p,-10,-20,'cheer',frame);
    p.restore();
    if (run.secret) icon(p,'star',x+24,feet-59,2);
  }
  if (run.game === 'tower') {
    // Close in on the summit and follow the bell rope.
    ledge(p,9,121,167,theme);
    for (const x of [28,49,134,155]) {
      rect(p,x,131,8,13,ink); rect(p,x+1,131,5,13,honey);
    }
    const pull = Math.sin(clamp(t/.68)*Math.PI), ring = Math.sin(t*14)*(1-clamp(t/2));
    const bellX = 111+ring*7;
    rect(p,108,0,6,30,ink); rect(p,110,0,2,30,sun);
    rect(p,bellX-2,45,4,35+pull*12,ink); rect(p,bellX-1,45,2,35+pull*12,paper);
    rect(p,bellX-6,76+pull*12,12,8,ink); rect(p,bellX-4,78+pull*12,8,4,sun);
    icon(p,'bell',bellX,34,3);
    for (const side of [-1,1]) for (let i=0;i<3;i++) {
      const length=4+i%2*6, x=bellX+side*(29+Math.abs(ring)*4), y=20+i*11;
      rect(p,x+(side<0 ? -length : 0),y,length,3,ink);
      rect(p,x+(side<0 ? -length : 0),y,length,2,sun);
    }
    friend(75,121-11*pull);
    for (let i=0;i<5;i++) {
      const rise = clamp((t-.08*i)/1.65);
      const x=151+(i%3)*34+Math.round(rise*17), y=123+Math.floor(i/3)*35-(1-(1-rise)**2)*(80-13*(i%2));
      const wing = Math.round(-2+3*Math.sin(t*15+i));
      rect(p,x-4,y-2,10,6,ink); rect(p,x-7,y-1,14,3,ink);
      rect(p,x-5,y,9,2,paper); rect(p,x-2,y-1,6,3,paper);
      rect(p,x+3,y-1,1,1,ink); rect(p,x+5,y,3,2,sun);
      for(let j=0;j<4;j++) {
        rect(p,x-1-j*2,y+wing*j/2-2,4,4,ink);
        rect(p,x-j*2,y+wing*j/2-1,3,2,paper);
      }
    }
    return;
  }
  // The third kite lifts the hero. Keep the other two in the same shot.
  const up = 1-(1-clamp(t/1.55))**2;
  const x = 124+Math.sin(t*3)*6, feet=137-up*18;
  ledge(p,92,137+up*23,67,theme);
  for (const side of [-1,1]) {
    const kx=x+side*(67+up*16), ky=66+Math.sin(t*4+side)*5-up*25;
    for(let i=0;i<52;i++) {
      const dx = kx+Math.sin(t*6+i*.15)*i*.14;
      rect(p,dx,ky+13+i,2,2,ink);
      if (i%12===9) { rect(p,dx-3,ky+12+i,8,4,ink); rect(p,dx-2,ky+13+i,6,2,side===1?ice:sun); }
    }
    icon(p,'kite',kx,ky,2);
  }
  rect(p,x-1,feet-76,3,30,ink); rect(p,x,feet-76,1,30,paper);
  icon(p,'kite',x,feet-91,3);
  friend(x,feet);
  for (const side of [-1,1]) for (let i=0;i<3;i++) {
    spark(p, x+side*(39+i*9), 88-i*25+Math.sin(t*3+i)*5, 2+i%2);
  }
}

export type Travel = { from: Run; path?: Point[] };
const blend = (a:number,b:number,t:number) => a + (b-a)*t;

export function paint(p: Pen, id: string, run: Run, motion: Travel | undefined, hint: boolean, time: number) {
  const theme = themes[id], start = motion?.from ?? run, game = run.game;
  const steps = motion?.path ?? [run];
  const duration = game === 'maze' ? Math.min(1.6, steps.length*.145) :
    game === 'jump' ? .28 + .12*Math.abs(run.x-start.x) : run.y !== start.y ? .48 : .18*Math.max(1,Math.abs(run.x-start.x));
  const u = motion ? clamp(time/duration) : 1;
  const progress = u * steps.length, i = Math.min(steps.length-1,Math.floor(progress));
  const a = foot(game,steps[i-1] ?? start), b = foot(game,steps[i] ?? run);
  const pan = Math.round(blend(cam(start),cam(run),u*u*(3-2*u)));
  const x = Math.round(blend(a.x,b.x,progress-i)-pan), floor = blend(a.y,b.y,progress-i);
  const jumping = game === 'jump' && a.x !== b.x;
  // A smooth ballistic hop. Feet come to rest at the selected ledge's actual height.
  const rise = jumping ? 4*(30 + 4*Math.abs(run.x-start.x))*u*(1-u) : 0;
  let shown = u < 1 ? start : run;
  if (game === 'maze' && u < 1 && i) {
    const passed = steps.slice(0,i).map(cell);
    const { rows } = order(id,run.round);
    shown = { ...start, ...steps[i-1],
      found: run.found.filter(n => start.found.includes(n) || passed.includes(n)),
      secret: start.secret || passed.some(n => rows[Math.floor(n/9)][n%9] === '*') };
  }
  const age = Math.max(0,time-duration);
  const win = shown.won;
  const y = Math.round(floor-rise);
  const frame = Math.floor(time*8);
  const pose: Pose = u === 1 ? 'idle' : jumping ? 'jump' : 'run';
  theme.sky(p,time,pan);
  if (win) {
    celebrate(p,id,run,Math.min(2.5,age));
    return pan;
  }
  if (game === 'maze') maze(p,id,shown,time,hint);
  else if (game === 'tower') tower(p,id,shown,time,hint);
  else islands(p,id,shown,time,pan,hint);

  rect(p,x-7,floor-1,14,2,'#16132c85');
  p.save();
  p.translate(x,y);
  if ((u < 1 && a.x !== b.x ? b.x < a.x : run.facing < 0)) p.scale(-1,1);
  theme.hero(p,-10,-20,pose,frame);
  p.restore();
  if (shown.secret) icon(p,'star',x+7,Math.max(6,y-22));
  if (u===1 && motion && age<.64 && (jumping || start.y !== run.y || run.found.length>start.found.length)) {
    for (let j=0; j<6;j++) spark(p,x+(j%2 ? 1:-1)*(6+j*6*age),y-5-(30+4*j)*age+59*age*age,1);
  }
  return pan;
}
