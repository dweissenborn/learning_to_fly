import { type Pen, rect, sprite } from '../../arcade/pixels';
import { themes } from '../../arcade/draw';
import { trainCap } from '../../arcade/wildHarbours';
import { type Edition, type Writer, islands } from './letters';
import { token } from './tokens';

export const ink='#201938', cream='#fff7cf', gold='#ffcf48', coral='#f34455', pool='#55e6ed', fern='#84dc54';
export const clamp=(n:number)=>Math.min(1,Math.max(0,n));
export const ease=(u:number)=>clamp(u)**2*(3-2*clamp(u));
export const mix=(a:number,b:number,k:number)=>a+(b-a)*k;

// Domino-sized signs always keep a solid edge against the scenery.
export function plaque(p:Pen,x:number,y:number,w:number,h:number,c=ink) {
  rect(p,x+2,y,w-4,h,c);rect(p,x,y+2,w,h-4,c);
}
export function line(p:Pen,x:number,y:number,u:number,v:number,w:number,c:string) {
  const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
  for(let i=0;i<=n;i++) rect(p,x+(u-x)*i/n-w*.5,y+(v-y)*i/n-w*.5,w,w,c);
}
export function shine(p:Pen,x:number,y:number,r=3) {
  rect(p,x-r,y,r*2+1,1,gold);rect(p,x,y-r,1,r*2+1,cream);
}
export function animal(p:Pen,id:Writer,x:number,y:number,t:number,scale:number,pose:'idle'|'run'|'jump'|'cheer'='idle') {
  p.save();p.translate(Math.round(x),Math.round(y));p.scale(scale,scale);
  themes[islands[id].port].hero(p,-10,-20,pose,Math.floor(t*8));
  p.restore();
}
const gull=['w......w','.ww..ww.','...ww...'];
const frond=['....y...','...yyg..','...yll..','..yyllg.','..yllgd.','.yyllggd','..ygggd.','.yllggdd','yllggddd','...bb...','...bb...'];
function grove(p:Pen,x:number,y:number,s:number,id:Writer) {
  const {turf:[light,green,bark,dark]}=themes[islands[id].port];
  p.save();p.translate(Math.round(x),Math.round(y));p.scale(s,s);
  sprite(p,-4,-11,frond,{y:light,l:green,g:bark,d:dark,b:ink});
  p.restore();
}
// The paper kite stays the same fish when Flick swaps its spots and stripes.
// Save the live fish and ray for the reward.
export function fishKite(p:Pen,e:Edition,x:number,y:number,size=1) {
  p.save();p.translate(Math.round(x),Math.round(y));p.scale(size,size);
  sprite(p,-8,-8,[
    '.....kkkk.......','.....kccck......','....kkccckkk....','k..kyykkkkyykk..',
    'kykyywwyyywywyk.','kkyywwyywwkkwykk','kyywwyywwykkwyyk',
    'kkyyyywwyyyyyykk','kykyyyyyyyyykk..','k..kkkccckkk....',
    '.....kccck......','.....kkkk.......','.......k........',
    '......kk........','......k.........','.....k..........',
  ],{k:ink,y:gold,w:cream,c:pool});
  for(const dy of [-7,1]) {
    if(e) { rect(p,-2,dy,1,2,ink); rect(p,0,dy,1,2,ink); }
    else rect(p,-1,dy,1,1,ink);
  }
  p.restore();
}
export function bow(p:Pen,x:number,y:number,e:Edition,size=1) {
  p.save();p.translate(Math.round(x),Math.round(y));p.scale(size,size);
  sprite(p,-7,-5,[
    'kkk........kkk','kfwkk....kkwfk','kfwpwkkkkwpfwk','kfwwwpkkpwwwfk',
    'kfwfwkyykwfwfk','kfwfwkyykwfwfk','kfwwwpkkpwwwfk','kfwpwkkkkwpfwk','kfwkk....kkwfk','kkk........kkk',
  ],{w:cream,k:ink,f:e?'#364b9a':coral,p:e?'#7b56ba':coral,y:gold});
  for(const side of [-1,1]) {
    const dx=side<0?-5:2;
    if (e) rect(p,dx,-1,3,2,ink);
    else for(let i=0;i<2;i++) rect(p,dx+2*i,-2-i,1,4+i*2,ink);
  }
  p.restore();
}
export function ant(p:Pen,x:number,y:number,t:number) {
  rect(p,x-4,y-2,4,4,ink); rect(p,x-1,y,4,2,ink);
  rect(p,x+1,y-4,5,5,ink);rect(p,x+4,y-3,1,1,cream);
  rect(p,x+1,y-6,1,2,ink);rect(p,x+5,y-6,1,2,ink);
  const step=Math.round(Math.sin(t*11+x));
  for (let i=-3;i<=3;i+=3) rect(p,x+i+(i?step:-step),y+2,1,2,ink);
}
export function bell(p:Pen,x:number,y:number,on:boolean,size=1) {
  p.save();p.translate(Math.round(x),Math.round(y));p.scale(size,size);
  sprite(p,-7,-7,['......kk......','.....kyyk.....','....kkyykk....','...kyyyyyyk...',
    '..kywwyyyook..','..kwwyyyyook..','..kwyyyyyoek..','..kyyyyyyoek..','.kyyyyyyooeek.',
    'kwwyyyyyyyyoek','kyoooooooooeek','kkkkkkkkkkkkkk','.....kyyk.....','......kk......'],
    {k:ink,w:cream,y:on?gold:'#b5c9ee',o:on?'#f37a35':'#8090bf',e:on?'#ac4130':'#454981'});
  if (on) shine(p,-5,-4,2);
  p.restore();
}
// The feather marks one covered place in both views of Fern's night sky.
export function feather(p:Pen,x:number,y:number,size=1) {
  p.save();p.translate(Math.round(x),Math.round(y));p.scale(size,size);
  sprite(p,-6,-6,[
    '........kkkk','......kkwwwk','....kkwwooyk','...kwkwoyoyk',
    '..kwwooyooyk','.kwwooyoydk.','.kwooyoddkk.','kwooyykkk...',
    'koooyddk....','.kyykkk.....','.yk.........','yk..........',
  ],{k:ink,w:cream,y:gold,o:'#e88142',d:'#974251'});
  p.restore();
}
function grass(p:Pen,x:number,y:number,w:number,id:Writer) {
  const [light,green,bark,dark]=themes[islands[id].port].turf;
  for(let i=4;i>0;i--) {
    rect(p,x+6*i,y+4*i,w-12*i,6,dark); rect(p,x+6*i,y+4*i,w-15*i,4,bark);
  }
  plaque(p,x,y,w,8,green);rect(p,x+4,y,w-8,3,light);
  for(let i=10;i<w-6;i+=9) rect(p,x+i,y+4,2,3,i%2?light:green);
}
export function water(p:Pen,id:Writer,t:number,y:number) {
  const night=id==='fern';
  rect(p,0,y,256,144-y,night?'#25255a':'#187caa');
  rect(p,0,y,256,5,night?'#6569b6':'#39bfca');
  for(let i=0;i<32;i++) {
    const x=(i*51+Math.floor(8*t))%279-24;
    rect(p,x,y+2+i*13%(140-y),4+i%14,i%2+1,i%3?(night?'#4b4b97':'#42cdd3'):cream);
  }
}

// Keep the souvenir in a corner. The child's solution remains on stage
// when movement is off, including every occupied seat, bow and bell.
function postage(p:Pen,id:Writer,e:Edition,t:number) {
  const x=227,y=115;
  plaque(p,x-23,y-24,46,48,ink);plaque(p,x-21,y-22,42,44,cream);plaque(p,x-18,y-18,36,36,'#235086');
  for(let i=0;i<4;i++) for(const s of [-1,1]) rect(p,x-18+i*10,y+s*20-1,5,2,coral);
  token(p,id,e,x,y,2,t);
  for(let i=0;i<4;i++) shine(p,x+(i%2?22:-22),y+(i>1?20:-20),2+Math.round(Math.sin(t*5+i)));
}

function switchback(p:Pen,e:Edition,t:number,won:boolean) {
  const n=e?2:3;
  for(let i=n;i>=0;i--) {
    const a=70+i*26;
    grass(p,a,88-i*17,133-i*17,'zig');
    if(i===0) continue;
    const dx=i%2?0:1;
    line(p,a+14+dx*36,86-i*17,a+26+(1-dx)*32,103-i*17,4,ink);
    line(p,a+14+dx*36,85-i*17,a+26+(1-dx)*32,102-i*17,2,cream);
  }
  for (let i=0;i<3;i++) grove(p,78+i*9,88,1+i%2,'zig');
  if(!won) return;

  const a=ease((t-1.9)/1.3);
  // Zig pulls out of the stone curl and catches his new passenger.
  for(let i=0;i<95;i++) {
    const radius=42-i*.33,x=69-Math.cos(i*.079)*radius,y=77-Math.sin(i*.079)*radius;
    rect(p,x-6,y-6,12,12,'#743855');rect(p,x-5,y-5,10,10,'#e87954');rect(p,x-2,y-3,5,3,'#ffdb7f');
  }
  const x=51+74*a, y=108-6*Math.sin(Math.PI*a);
  plaque(p,x-28,y,87,10,ink);rect(p,x-26,y+2,82,4,gold);
  rect(p,x+50,y-7,9,10,ink);rect(p,x+52,y-5,4,9,coral);
  animal(p,'zig',x,y,t,3,a<.8?'run':'cheer');
  const h=e?38:25;
  p.save(); p.translate(Math.round(189+(x+h-189)*a),Math.round(y-14-40*Math.sin(Math.PI*a)));
  if(!e) p.rotate(Math.round(a*8)*Math.PI/2);
  token(p,'zig',e,0,0,2,t);p.restore();
}

function kitefin(p:Pen,e:Edition,t:number,won:boolean) {
  grass(p,63,85,154,'flick');
  for(let i=0;i<6;i++) grove(p,78+i*19,85,i%3+1,'flick');
  const x=207+Math.sin(t*2)*8, y=31+Math.cos(t*3)*5;
  line(p,61,87,x,y,1,ink);
  const total=e?7:6;
  const tied=won?total:total-islands.flick.letters[e].answer;
  let lastX=x-13,lastY=y;
  for(let i=0;i<tied;i++) {
    const a=x-27-i*17,b=y+3+i*1.5+Math.sin(i*1.2+t*4)*4;
    line(p,lastX,lastY,a,b,2,ink);
    bow(p,a,b,e);
    lastX=a;lastY=b;
  }
  fishKite(p,e,x,y,3);
  if(!won) return;
  const u=ease((t-1.9)/1.7);
  if(e) {
    plaque(p,107,110,78,7,'#193d68');
    token(p,'flick',e,87+68*u,111+Math.sin(t*4)*3,3,t);
  } else {
    token(p,'flick',e,105+56*u,111-45*u-15*Math.sin(Math.PI*u),3,t);
    for(let i=0;i<9;i++) rect(p,133+i*6,107-12*Math.sin(i*1.4+t*4),2,3,cream);
  }
}

function acorn(p:Pen,e:Edition,t:number,won:boolean) {
  const n=islands.rusty.letters[e].answer;
  grass(p,39,93,78,'rusty');grass(p,168,93,77,'rusty');
  for(const i of [76,194,214]) grove(p,i,90,i===194?4:3,'rusty');
  if(!won) {
    // All the ants are waiting. Let the player work out how many cars to send.
    plaque(p,52,25,190,35,ink);plaque(p,54,27,186,31,cream);
    for(let i=0;i<2*n;i++) ant(p,146+(i-n+.5)*22,44,t);
    return;
  }
  const y=e?77:58, a=ease((t-3.1)/.8);
  if(e) {
    rect(p,0,0,256,60,'#463054');
    for(let i=0;i<12;i++) {
      const x=i*23;
      line(p,x,0,x+9,22,6,'#b55f4b');
      for(const s of [-1,1]) line(p,x+9,22,x+9+s*10,32+(i%5)*3,3,'#e7854b');
    }
    token(p,'rusty',e,139+14*a,30-6*Math.sin(Math.PI*a),2,t);
  } else {
    for(const x of [86,215]) rect(p,x,60,7,40,ink);
    token(p,'rusty',e,114+46*a,106+Math.sin(t*3)*3,3,t);
  }
  rect(p,63,y,182,7,ink);rect(p,64,y,180,3,gold);
  for(let i=0;i<n;i++) {
    const x=92+i*38+19*a;
    rect(p,x-18,y-7,37,4,ink);
    plaque(p,x-15,y-35,30,19,ink);plaque(p,x-13,y-33,26,15,cream);
    for(const s of [-1,1]) {
      const hand=Math.floor(t*6+s)%2;
      ant(p,x+s*6,y-26,t);
      rect(p,x+s*10,y-28-hand,2,3+hand,ink);
      rect(p,x+s*6-3,y-6,6,6,ink);rect(p,x+s*6-1,y-4,2,2,gold);
    }
    p.save();p.translate(Math.round(x),y-15);p.scale(2,2);trainCap(p,0,0);p.restore();
  }
}

function owlet(p:Pen,x:number,t:number,e:Edition,i:number) {
  const u=clamp((t-2-i*.24)/.84);
  const hop=e?0:Math.round(8*Math.sin(u*Math.PI));
  const bow=e?Math.round(ease(u)*3):0;
  const coat={k:ink,c:cream,y:gold,g:'#ce7332',r:'#944750'};
  p.save();p.translate(x,101-hop);p.scale(2,2);
  sprite(p,-6,-8,[
    '...kkkkkk...','..krgccgrk..','.krgccccgrk.','kgcgccccgcgk',
    'kkkgccccgkkk','...kggggk...','..kykkkkyk..','..kk....kk..',
  ],coat);
  sprite(p,-6,-14+bow,[
    '...kkkkkk...','.kkggggggkk.','kggccggccggk','kgccccccccgk',
    'kccccyycccck','kccccyycccck','.kcccccccck.','..krccccrk..','...kkkkkk...',
  ],coat);
  for(const eye of [-3,2]) {
    rect(p,eye,-10+bow,2,bow?1:2,ink);
    if(!bow) rect(p,eye,-10,1,1,cream);
  }
  p.restore();
  if(!e) sprite(p,x+7,66-hop*2,['..kkkk','..k..k','..k...','kkk...','kkk...'],{k:cream});
}

function wingbeat(p:Pen,e:Edition,t:number,won:boolean) {
  grass(p,72,101,148,'fern');
  for(let i=0;i<6;i++) grove(p,84+i*25,101,i%2+2,'fern');
  const n=islands.fern.letters[e].answer;
  if(!won) {
    const all=e?8:9;
    plaque(p,47,10,190,55,'#211a50');
    for(let i=0;i<all;i++) {
      const x=68+(i%5)*37,y=i<5?25:49;
      if(i<(e?n:all-n)) {
        plaque(p,x-8,y-9,17,18,'#8061a5');
        feather(p,x,y);
      } else shine(p,x,y,6+Math.round(2*Math.sin(t*3+i)));
    }
    return;
  }
  for(let i=0;i<n;i++) bell(p,43+i*27,27+Math.sin(t*3+i)*5,true);
  if(e) {
    for(let i=-16;i<=16;i++) {
      const w=Math.round(Math.sqrt(268-i*i));
      rect(p,204-w,50+i,2*w,1,cream);
    }
    sprite(p,199,50,['kk......kk','....yy....'],{k:ink,y:gold});
  }
  token(p,'fern',e,204,e?23:38+3*Math.sin(4*t),3,t);
  for(let i=0;i<3;i++) owlet(p,92+i*36,t,e,i);
}

// The same sky and island appear in the envelope, atlas and earned scene.
export function land(p:Pen,id:Writer,e:Edition,t:number,won=false) {
  themes[islands[id].port].sky(p,t,0);
  water(p,id,t,96);
  const draw={zig:switchback,flick:kitefin,rusty:acorn,fern:wingbeat}[id];
  draw(p,e,t,won);
  if(!(won && id==='zig')) {
    grass(p,3,117,89,id);
    animal(p,id,43,117,t,3,won?'cheer':'idle');
  }
  if(won) postage(p,id,e,t);
  else if(id!=='fern') {
    for(let i=0;i<2;i++) sprite(p,18+i*30+t*6,12+i*6+Math.sin(t*2)*2,gull,{w:cream});
  }
}
