import { rect, sprite, type Pen } from '../arcade/pixels';
import { reef } from '../arcade/reef';
import { parade, places, type FlagTrail, type Parade, type Place } from './flagPlay';
import type { Memories } from './flagBook';

// The lagoon and Speck are the same sprites he knows from Reef Island.
const ink = '#282042', white = '#fffbe3', gold = '#ffd345', coral = '#f44738', mint = '#94ffcd';
const paint = { k:ink, c:white, y:gold, r:coral, o:'#ff9035', b:'#aa3046', w:'#fff', l:mint,
  d:'#0b776b', g:'#34b757', p:'#ff8d9e', h:'#fc4b79', a:'#85e6ff', v:'#7955b1', t:'#c497ff' };
const sun = [
  '....y....', '.y.....y.', '...yyy...', '..ycccy..', 'y.ycccy.y', '..ycccy..', '...yyy...', '.y.....y.', '....y....',
];
const leaf = [
  '......lld','....llggd','..llgglgd','.lggglggd','lggglggd.', 'lgglggdd.', 'dglggdd..','dldddd...', 'l........',
];
const fruit = [
  '....gd...', '....gdggg', '...kggdd.', '.kkrdrrkk','khwpphhhr','khprhhrrb','.krrhrbbk','..kbbbk..','...kkk...',
];
function oval(p: Pen, x: number, y: number, rx: number, ry: number, color: string) {
  for (let i=-ry; i<=ry; i++) {
    const w = Math.round(rx*Math.sqrt(1-i*i/(ry+.3)**2));
    rect(p,x-w,y+i,2*w+1,1,color);
  }
}
function glint(p: Pen, x: number, y: number) {
  rect(p,x-2,y,5,1,white); rect(p,x,y-3,1,7,white); rect(p,x,y,1,1,gold);
}
function wake(p: Pen, x: number, y: number, w: number, t: number) {
  oval(p,x,y,w,3,'#167393');
  for (let i=-2;i<3;i++)
    rect(p,x+w*i*.42+Math.sin(t*4+i)*2-3,y+(i%2===0?2:-2),5+w*.12,1,white);
}

const prawn = [
  '...........kkkkk.......', '.......kkkkooyyykk.....', '.....kkrrroyyookyok....',
  '....kooyyrrroooooyyk...', '...kppppoyrrrkrrrooyk..', '...kppkkkkoorroorkrok..',
  '..kpwwccwkkrrrobrrrok..', '..kpcwckckrrobbkrrbok..', '..korckkkkobbkkkbrrok.k',
  '.koyycccyybkk..kbbbokok', '.kookyyybkk....kkbbrrok', '..kkkbbbkk...koooyrrrok',
  '...kpk..kpkk.koyyoookk.', '...khk...kpk..kkkyyk...', '....k.....k......kk....',
];
function shrimp(p: Pen, x: number, foot: number, t: number, flip=false) {
  p.save();
  p.translate(Math.round(x),Math.round(foot)); if (flip) p.scale(-1,1);
  sprite(p,-11,-15,prawn,paint);
  for (let i=0;i<10;i++) {
    const bend = Math.round(Math.sin(i/4)*4+Math.sin(t*5)*i*.13);
    rect(p,-3-i,-14-bend,1,1,ink);
    rect(p,-5-i,-13-bend*.7,1,1,ink);
  }
  rect(p,-5,-9,2,2,'#fff'); rect(p,-6,-8,3,3,ink); rect(p,-5,-8,1,1,'#fff');
  p.restore();
}
const shell = [
  '.....kk..kk..kk.....','...kkcpkkcckkpckk...','..kccppccppccppcck..',
  '.kcccppccppccppccck.', 'kkcpccccpccpccccpckk','kppcpcpcpccpcpcpcppk',
  '.kpphppcpccpcpphppk.', '..kphpphpccphpphpk..','...khpphphhphpphk...',
  '....kkphpccphpkk....','......kkphhpkk......','........kkkk........',
];
function raft(p: Pen,x: number,y: number,isSun: boolean,t: number, ready = false) {
  const jump = ready ? Math.max(0,Math.sin(t*6))*5 : 0;
  wake(p,x,y+8,53,t);
  for (const s of [-1,1]) {
    rect(p,x+s*33-2,y-12,5,17,ink);
    rect(p,x+s*33-1,y-12,2,17,'#d78254');
  }
  shrimp(p,x+(isSun?6:-6),y-jump,t,isSun);
  rect(p,x-48,y-1,97,9,ink); rect(p,x-50,y+1,101,4,ink);
  rect(p,x-47,y,95,6,'#be5548'); rect(p,x-47,y,95,2,'#ffcc71');
  for (let i=-3;i<=3;i++) {
    rect(p,x+i*13-2,y,3,6,'#813b42');
    rect(p,x+i*13-1,y,1,4,'#fff1a0');
  }
  oval(p,x,y+2,8,7,ink); sprite(p,x-4,y-2,isSun?sun:leaf,paint);
}
export function crab(p: Pen,x:number,y:number,id:Place,t:number,scale=1,active=false) {
  p.save(); p.translate(Math.round(x), Math.round(y)); p.scale(scale,scale);
  reef.hero(p,-10,-20,active?'cheer':'idle',Math.floor(7*t));
  if (id==='zip') sprite(p,-9,-20,['kt.....tk','ktk...ktk','kttktkttk','.kvvtvvk.','..kkvkk..','....k....'],paint);
  if (id==='pearl') sprite(p,-7,-20,['..kkk..','.kawwk.','kawwwwk','katwwak','.kattk.','..kkk..'],paint);
  p.restore();
}
function pennant(p: Pen,x: number,foot: number,t: number,high: boolean,small = false) {
  const y = foot-(small?17:31), w=small?13:20, h=small?6:10, c=high?'#fdec31':coral;
  const pole=x-(small ? 15 : 1);
  const base=small ? foot+10 : foot;
  rect(p,pole-1,y-2,4,base-y+3,ink); rect(p,pole,y-2,2,base-y+2,white);
  for (let i=0;i<=w;i++) {
    const r=Math.ceil(h*(w-i)/w), yy=y+h+Math.round(Math.sin(t*5-i*.27)*i*.09);
    rect(p,pole+i,yy-r-1,1,r*2+3,ink);
    rect(p,pole+i,yy-r,1,r*2+1,i<=2?white:c);
  }
  rect(p,pole+5,y+h-2,3,5,high?ink:gold);rect(p,pole+4,y+h-1,5,3,high?ink:gold);
  rect(p,pole,y-4,3,3,ink); rect(p,pole+1,y-3,1,1,gold);
}
function post(p: Pen, x: number, y: number, filled: boolean, t: number, high: boolean) {
  if (filled) {
    // A raft has a fixed mast. A crab holds its own pole in its left claw.
    const onSand=y>80;
    pennant(p,onSand ? x-8 : x,y+16,t,high);
    if(onSand) { rect(p,x-9,y+16,4,6,ink); rect(p,x-8,y+16,2,6,white); }
    return;
  }
  oval(p,x,y,13,13,ink); oval(p,x,y,11,11,white); oval(p,x,y,9,9,high?ink:'#255094');
  rect(p,x-1,y-6,3,13,white); rect(p,x-6,y-1,13,3,white);
}

function littleTrain(p:Pen,t:number) {
  const x=10+71*Math.min(1,t/2);
  rect(p,0,61,224,4,ink); rect(p,0,62,224,1,'#ac7580');
  for(let i=0;i<25;i++) rect(p,i*9,64,4,3,ink);
  for(let i=0;i<3;i++) {
    const car=x-33*i;
    rect(p,car,39,32,18,ink);rect(p,car+1,40,30,15,i?'#a54338':'#0a8377');
    rect(p,car-1,37,34,4,ink);rect(p,car,38,32,2,coral);
    for(const dx of [4,13,22]) rect(p,car+dx,43,6,6,white);
    rect(p,car+1,52,30,2,gold);
    for(const dx of [7,24]) { oval(p,car+dx,58,4,4,ink); oval(p,car+dx,58,2,2,coral); }
  }
  rect(p,x+29,45,17,11,ink);rect(p,x+31,46,13,7,coral);
  rect(p,x+36,36,6,10,ink); rect(p,x+34,35,10,4,ink);
  for(let i=0;i<4;i++) {
    const k=(i+t*3)%4;
    oval(p,x+39-k*4,30-k*6,Math.round(2+k),Math.round(2+k),white);
  }
}
function letter(p: Pen,mem:Memories,train:boolean,t:number) {
  reef.sky(p,t,0);
  if(train) littleTrain(p,t);
  const x = (train?176:128) - Math.max(0,1-t)*22, y=59+Math.round(Math.sin(t*4)*2);
  wake(p,x,y+9,31,t);
  if(mem.raft) {
    for(let i=0;i<2;i++) {
      const top=y+2+i*4;
      rect(p,x-28+i*2,top,56-i*4,5,ink);
      rect(p,x-27+i*2,top+1,54-i*4,2,'#ffb858');
      for(const dx of [-17,17]) rect(p,x+dx,top,3,4,'#fff5b6');
    }
  }
  p.save(); p.translate(Math.round(x),y);p.scale(2,2);
  shrimp(p,0,-5,t);
  sprite(p,-10,mem.raft?-10:-8,shell,paint);
  p.restore();
  if(mem.raft) {
    rect(p,x+8,y-4,16,6,ink);rect(p,x+9,y-3,14,4,white);rect(p,x+15,y-3,2,4,coral);
  }
  // The flaps have identical weight. A picture stamp is a keepsake,
  // independent of which clue describes the water.
  if(mem.stamp==='post') {
    rect(p,5,72,246,72,ink);rect(p,7,74,242,70,'#795584');
    rect(p,126,74,4,70,'#523b6e');
  }
  for(const pos of [64,192]) {
    const a=pos-51, y=78;
    rect(p,a,y,102,65,ink);rect(p,a+2,y+2,98,62,'#ffedc3');
    rect(p,a+3,y+4,96,1,'#d7a57c');
    for(let j=0;j<17;j++) rect(p,a+3+2*j,y+4+j,96-4*j,1,'#ffe3ad');
    for(let j=0;j<11;j++) rect(p,a+4+j*9,y+2,6,2,j%2?'#3f67a0':coral);
    if(pos===64) {
      rect(p,pos-14,89,28,28,'#c28a5b'); rect(p,pos-12,91,24,24,ink);
      rect(p,pos-12,93,24,22,'#3c355b');
      if (train) { rect(p,pos-10,99,20,14,coral);rect(p,pos-5,101,10,7,white); }
    } else {
      oval(p,pos,103,15,15,'#117693'); oval(p,pos,103,13,13,'#aaf4f6');
      oval(p,pos,103,11,11,'#117693'); oval(p,pos,103,10,10,'#ffedc3');
      for(let i=0;i<21;i++) rect(p,pos+13*Math.sin(i*.3),103+13*Math.cos(i*.3),2,2,white);
    }
    if(mem.stamp && pos===64) {
      const sx=mem.stamp==='post'?7:20;
      rect(p,sx,83,22,26,white); rect(p,sx+2,85,18,22,'#236993');
      sprite(p,sx+6,89,leaf,paint); rect(p,sx+4,102,14,2,white);
      for(let i=0;i<6;i++) rect(p,sx-1,85+i*4,24,1,'#ffffff55');
    }
  }
}
export function shore(p:Pen,t:number) {
  p.save(); p.translate(0,-41);
  reef.sky(p,t,16);
  p.restore();
  rect(p,0,93,256,51,'#60d9cb');
  for(let x=0;x<256;x+=2) {
    const y=102+Math.floor(Math.sin(.075*x+t*1.5)*3+Math.cos(.014*x)*4);
    rect(p,x,y-3,2,4,white);
    rect(p,x,y,2,144-y,'#ffd585');rect(p,x,y,2,5,'#fff0b4');
  }
  for(let i=1;i<45;i++) rect(p,(i*i*29)%252,114+i*17%29,2+i%4,1,i%2?'#ffb163':white);
}
function tracks(p:Pen,mem:Memories,t:number) {
  // Seven marks follow the shape of the sketch. Let all seven stay lit.
  const n=Math.min(7,1+Math.floor(t*6));
  for(let i=0;i<n;i++) {
    const x=82+i*15,y=15-Math.round(Math.sin(i*.9)*(mem.sketch===0?6:2));
    if(mem.sketch===0 && i) for(let k=1;k<15;k++)
      rect(p,x-k,15-Math.sin((i-k/15)*.9)*6,1,2,ink);
    oval(p,x,y,3,3,ink); oval(p,x,y,2,2,mem.sketch===1?gold:white);
    if(mem.sketch===1 && i===n-1 && n<7) glint(p,x,y-6);
  }
  if(mem.sketch===0 && n>=3) {
    rect(p,105,6,15,2,ink);rect(p,108,8,8,1,coral);
    for(let j=0;j<6;j++) rect(p,113-j,j,1+j,1,white);
  }
}

function board(p: Pen,t: number,flags:Place[],mem:Memories,high:boolean) {
  tracks(p,mem,flags.length ? 4 : t);
  for (let i=0;i<2;i++) {
    const x=64+i*128, y=67+Math.round(Math.sin(t*3+i));
    const left=flags.includes(places[2*i]), right=flags.includes(places[2*i+1]);
    raft(p,x,y,i===0,t,left&&right);
    post(p,x-33,y-24,left,t,high);post(p,x+33,y-24,right,t,high);
  }
  for(let i=0;i<3;i++){
    const id=places[4+i],x=43+i*85,active=flags.includes(id);
    oval(p,x,135,19,3,'#d88654');
    crab(p,x,135,id,t,1,active);
    post(p,x,99,active,t,high);
  }
}

function procession(p:Pen,t:number,lead:Parade,high:boolean) {
  // A single crab gets the whole beach. With three, the chosen raft
  // leads the line. Keep every participant and all five flags in view.
  const one = lead==='leaf'||lead==='sun';
  const progress = Math.min(1,t/2), ease=progress*(2-progress);
  const beat = Math.abs(Math.sin(t*Math.PI*2));
  if(lead==='sun') {
    for(let i=0;i<3;i++) {
      const x=43+i*85;
      for(let y=56;y<125;y++) {
        const w = (y-56)*.43;
        rect(p,128+(x-128)*(y-56)/69-w,y,2*w+1,1,'#fff59290');
      }
    }
  }
  for(const side of (one?[0]:[-1,1])) {
    const x=128+side*(56+17*ease)+(one?-65+65*ease:0), y=55+Math.round(Math.sin(t*3+side)*2);
    raft(p,x,y,one?lead==='sun':side<0,t,true);
    pennant(p,x-33,y-8,t,high);pennant(p,x+33,y-8,t,high);
    if(lead==='leaf') sprite(p,x+13,y-13-12*beat,fruit,paint);
  }
  if (one) {
    for(let i=0;i<3;i++) {
      const x=43+i*85-(1-ease)*20+7*Math.sin(t*Math.PI), foot=134-beat*(i===1?7:4);
      oval(p,x,136,21,3,'#d88654');
      crab(p,x,foot,places[4+i],t,2,true);
      pennant(p,x,foot-42,t,high,true);
      if(lead==='sun') for(const sign of [-1,1]) glint(p,x+sign*17,foot-32-beat*2);
    }
    return;
  }
  const x=72+56*ease+Math.sin(t*Math.PI)*11, y=135-5*beat;
  if(lead==='speck'){
    for(let i=0;i<Math.floor(ease*9);i++) oval(p,18+i*10,127+(i%2)*5,2,2,ink);
  } else if(lead==='zip'){
    for(let i=0;i<x-26;i++){
      const yy=90+Math.abs((i+Math.round(t*25))%30-15)*1.4;
      rect(p,i,yy,1,9,ink);rect(p,i,yy+2,1,5,'#f456ba');rect(p,i,yy+3,1,1,white);
    }
  } else {
    const radius = Math.round(4+20*ease), bx=x+60,by=y-42;
    oval(p,bx,by,radius,radius,'#63529d');oval(p,bx,by,radius-1,radius-1,'#fff6fb');
    oval(p,bx,by,radius-3,radius-3,'#bce3ff');
    if(ease>.55) for(const [i,color] of ['#fe7196',gold,'#51c57c','#468beb','#9156b7'].entries())
      for(let j=0;j<=40;j++) rect(p,bx+Math.cos(j*.07854)*(14-i*2),by+4-Math.sin(j*.07854)*(14-i*2),2,3,color);
    glint(p,bx-radius*.5,by-radius*.5);
  }
  oval(p,x,136,23,3,'#d88654'); crab(p,x,y,lead,t,2,true);
  pennant(p,x,y-42,t,high,true);
}
export function drawFlag(p:Pen,trail:FlagTrail,mem:Memories,t:number,high:boolean) {
  if(trail.step==='letter') return letter(p,mem,!!trail.train,t);
  shore(p,t);
  const lead = trail.step==='parade' && parade(trail.flags);
  if(lead) procession(p,t,lead,high);
  else board(p,t,trail.flags,mem,high);
}
