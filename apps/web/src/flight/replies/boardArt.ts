import { number, themes } from '../../arcade/draw';
import { type Pen, rect, sprite } from '../../arcade/pixels';
import { type Writer, type Edition, islands } from './letters';
import { type Board, type Train, type Kite, type Sky, type Sled, high, gap, glide, bows, winds, gates, hintMove, complete, sledStart } from './play';
import { ink, cream, gold, coral, pool, feather, fishKite, animal, bow, ant, bell, line, plaque, land, mix, ease, clamp, shine, water } from './land';
import { token } from './tokens';

export type Action = {before:Board;key:number};
const clue='#ffdf42';
function sign(p:Pen,x:number,y:number,n:number,selected=false) {
  plaque(p,x-10,y-9,21,19,ink);
  plaque(p,x-8,y-7,17,15,selected?clue:cream);
  number(p,n,x,y,ink);
}
function rail(p:Pen,x:number,y:number,a:number,b:number) {
  line(p,x,y,a,b,8,ink);line(p,x,y,a,b,4,'#9e5282');line(p,x,y-2,a,b-2,2,cream);
}
function marker(p:Pen,x:number,y:number,t:number) {
  const dy=Math.floor(1+Math.sin(t*6)*2);
  for (let i=0;i<8;i++) {
    rect(p,x-8+i,y+dy+i,17-2*i,2,ink);
    if(i>0 && i<7) rect(p,x-6+i,y+dy+i,13-2*i,1,clue);
  }
}
function car(p:Pen,x:number,y:number,t:number) {
  rect(p,x-11,y+1,23,10,ink);rect(p,x-8,y+2,16,6,'#c67839');
  rect(p,x-10,y+1,21,3,gold);
  for (const i of [-6,6]) {
    rect(p,x+i-3,y+9,6,5,ink);rect(p,x+i-1,y+10,2,2,cream);
    ant(p,x+i,y-3,t);
  }
}

// The quantities are part of the scene and remain countable when paused.
// A first try is a guess, never an automatic move to the right answer.
export function countPicture(p:Pen,id:Writer,e:Edition,t:number,help:boolean,attempt?:number) {
  const {port}=islands[id];
  themes[port].sky(p,t,0);
  if (id==='zig') {
    for(let i=1;i<=10;i++) {
      const x=7+22*i-12,y=118-i*6;
      rect(p,x-11,y,23,143-y,ink);rect(p,x-10,y+1,21,141-y,i%2?'#8b394c':'#a94b4d');
      sign(p,x,y+9,i,attempt===i);
      if (i===sledStart[e]) {
        rect(p,x-10,y-4,22,4,gold);animal(p,'zig',x,y-4,t,2);
      }
      if(help && (i-sledStart[e])*(e?1:-1)>0) shine(p,x,y-7,3);
    }
  } else if (id==='flick') {
    const needed=e?7:6,tied=e?4:2;
    fishKite(p,e,209,42+Math.sin(t*4)*3,4);
    line(p,19,97,205,51,3,ink);
    for(let i=0;i<needed;i++){
      const x=27+i*27, y=96-i*7;
      plaque(p,x-11,y-11,22,22,ink);plaque(p,x-8,y-8,16,16,i<tied?cream:help?gold:'#d1f2f7');
      if(i<tied) bow(p,x,y,e);
      if(help && i>=tied) marker(p,x,y+12,t);
    }
  } else if(id==='rusty') {
    const n=e?8:6;
    plaque(p,8,42,240,67,cream);
    for(let i=0;i<n;i++){
      const x=128+(i-(n-1)/2)*28;
      if(help && i%2===0) plaque(p,x-11,50,52,47,'#ffda82');
      p.save();p.translate(x,74);p.scale(2,2);ant(p,0,0,t);p.restore();
    }
  } else {
    const n=e?8:9, cover=e?3:4;
    plaque(p,10,25,236,94,'#211a50');
    for(let i=0;i<n;i++) {
      const x=30+(i%5)*49,y=i<5?55:93;
      if (i<cover) {
        plaque(p,x-15,y-16,31,32,help?gold:cream);
        plaque(p,x-13,y-14,27,28,'#4c4075');
        feather(p,x,y,2);
      } else {
        const radius=6+Math.round(1.2*Math.sin(t*3+i));
        plaque(p,x-5,y-5,11,11,gold);shine(p,x,y,radius+5);
      }
    }
  }
}

// A worked example has its own quantities. The game board and its answer
// choices come back together when the learner chooses to take their turn.
export function example(p:Pen,id:Writer,e:Edition,t:number) {
  themes[islands[id].port].sky(p,t,0);
  plaque(p,12,19,232,108,ink);plaque(p,16,23,224,100,'#26516a');
  const u=ease((t-.32)/1.58);
  if (id==='zig') {
    const n=e?4:2;
    for(let i=0;i<n;i++) {
      const x=128+40*(i-(n-1)/2);
      sign(p,x,94,e?2+i:5+i);
      if (i>0) line(p,x-29,95,x-11,95,2,cream);
    }
    animal(p,id,e?68+120*u:148-40*u,82-Math.abs(Math.sin(u*(n-1)*Math.PI))*12,t,2,u<1?'run':'idle');
  } else if (id==='flick') {
    const n=e?5:4;
    for(let i=0;i<n;i++) {
      const x=128+42*(i-(n-1)/2);
      plaque(p,x-19,48,38,42,ink);plaque(p,x-16,51,32,36,cream);
      if (i<(e?3:1)) bow(p,x,69,e,2);
      else if (i/n<=u) marker(p,x,39,0);
    }
  } else if (id==='rusty') {
    rail(p,32,94,224,94);
    for(const i of [0,1]) {
      p.save();p.translate(90+i*72,66);p.scale(2,2);
      car(p,0,0,t);
      p.restore();
    }
  } else {
    const n=e?6:5;
    for(let i=0;i<n;i++) {
      const x=128+34*(i-(n-1)/2);
      plaque(p,x-15,53,31,33,ink);
      if(i<2 && u>0) feather(p,x,30+39*u,2);
      if(i>=2 || u<.68) {
        plaque(p,x-5,64,11,11,gold);shine(p,x,69,10);
      }
    }
  }
}

// Branch points and sky chimes use the same geometry for drawing and taps.
const windCell=(i:number)=>[35+i%7*31,22+Math.floor(i/7)*25];
const junctions=(e:Edition)=>[[76,73],[76,e?119:27],[180,e?119:27],[180,73]];
const railSign=(e:Edition,i:number,x:number,y:number)=>[x+(i<2?-29:29),y+(i===0||i===3?(e?-17:17):0)];
const chimes=(e:Edition)=>e?[[49,48],[128,34],[207,48]]:[[34,62],[81,37],[128,80],[175,37],[222,62]];
const deck=(high:boolean)=>high?73:121;
export function hit(b:Board,e:Edition,x:number,y:number):number|undefined {
  if(x<0 || y<0 || x>256 || y>144 || complete(b,e)) return;
  if(b.kind==='zig') return y<=91?1:0;
  if(b.kind==='flick') {
    const [a,c]=windCell(b.at);
    if (Math.abs(a-x)<15 && Math.abs(c-y)<12) return;
    if (Math.abs(a-x)<15) return y<c?0:2;
    if (Math.abs(c-y)<12) return x<a?3:1;
    return;
  }
  const targets=b.kind==='rusty'?junctions(e):chimes(e);
  if(b.kind==='rusty') {
    const plate=targets.findIndex(([u,v],i)=>{
      const [a,c]=railSign(e,i,u,v);
      return Math.abs(x-a)<=12 && Math.abs(y-c)<=11;
    });
    if(plate>=0) return plate;
  }
  const n=targets.findIndex(([a,c])=>Math.abs(x-a)<=21 && (b.kind==='rusty'?Math.abs(y-c)<=22:y>=c-22 && y<=c+41));
  if (n>=0) return n;
}
function sled(p:Pen,b:Sled,e:Edition,t:number,help:boolean,action?:Action) {
  const end=b.path.length, lane=b.path.at(-1)===1, prior=b.path.at(-2)===1;
  const u=action?ease(t/.51):1, dy=deck(lane)-deck(prior);
  themes.fossil.sky(p,t,(end+u)*19);
  for(let i=0;i<gates(e);i++) {
    const x=10+i*14+Math.floor(i/3)*6;
    plaque(p,x,6,13,10,ink);rect(p,x+2,8,9,6,i<end?gold:cream);
  }
  const y0=deck(prior), y1=deck(lane);
  const shift=Math.round(132*(1-u));
  for (const i of [0,1]) {
    const y=deck(!!i);
    for(let a=-18;a<=261;a+=18) rect(p,a+shift%18,y+4,4,11,'#62314a');
    rail(p,-5,y,262,y);
  }
  // Each fork moves under the sled while the runner stays in view.
  for(let j=-1;j<2;j++) {
    const a=59+shift+132*j, b=a+110;
    rail(p,a,73,b,121); rail(p,a,121,b,73);
  }
  for(let n=Math.max(0,end-1);n<=end;n++) {
    if(n>=gates(e)) continue;
    const x=184+shift+(n-end)*132;
    if(n<end && u>.83) continue;
    const y=deck(high(n,e));
    if (help && n===end) marker(p,x,y-46,t);
    token(p,'zig',e,x,y-20+Math.sin(t*4)*2,2,t);
  }
  const y=mix(y0,y1,u)-(lane?19:4)*Math.sin(Math.PI*u);
  if (dy!==0 && u<1) for(let i=1;i<=4;i++) rect(p,46-i*6,y-dy*i/19,4,2,cream);
  rect(p,23,y-7,57,7,ink);rect(p,25,y-6,53,4,gold);
  rect(p,77,y-12,4,8,ink);rect(p,75,y-11,3,7,coral);
  animal(p,'zig',51,y-6,t,2,u<1?'jump':'idle');
  if (action && high(end-1,e)===lane && u>.8 && t<1.4)
    for(let i=0;i<5;i++)shine(p,62+i*8,y-28-(t-.3)*31+i%2*5);
}
function kite(p:Pen,b:Kite,e:Edition,t:number,help:boolean,action?:Action) {
  const from=action?.before.kind==='flick'?action.before:b;
  const path=action?glide(from.at,action.key,e):[];
  const u=path.length?ease(t/(.16+.11*path.length)):1;
  const [ax,ay]=windCell(from.at),[bx,by]=windCell(b.at);
  themes.cape.sky(p,t,0);
  plaque(p,17,6,222,132,ink);
  for(let n=0;n<35;n++){
    const [x,y]=windCell(n);
    const wall=winds[e][Math.floor(n/7)][n%7]==='#';
    if(wall){
      plaque(p,x-14,y-11,29,22,'#966345');rect(p,x-13,y-10,26,5,'#ffcc6e');
      rect(p,x-10,y,9,2,'#ef914b');
      continue;
    }
    plaque(p,x-15,y-12,30,24,n%2?'#3b779d':'#35658c');
    if(help && !complete(b,e) && glide(b.at,hintMove(b,e),e).includes(n)) plaque(p,x-13,y-10,26,20,'#ffcb42');
    const target=bows[e].includes(n);
    if(target && !from.caught.includes(n) && !(b.caught.includes(n) && u*path.length>=path.indexOf(n)+1)) {
      plaque(p,x-11,y-9,22,18,cream);bow(p,x,y,e);
    } else if(b.caught.includes(n)) shine(p,x,y);
    else rect(p,x-1,y,3,2,'#b3e6ff');
  }
  const x=mix(ax,bx,u),y=mix(ay,by,u);
  for(let i=0;i<b.caught.length;i++) {
    const u2=Math.max(0,u-(i+1)*.09);
    rect(p,mix(ax,bx,u2)-7+i*4,mix(ay,by,u2)+7,4,3,i%2?coral:cream);
  }
  plaque(p,x-12,y-10,24,20,pool);fishKite(p,e,x,y);
}

function routePoint(nodes:number[][],t:number) {
  const i=Math.min(nodes.length-2,Math.max(0,Math.floor(t)));
  const [a,b]=nodes[i],[x,y]=nodes[i+1];
  return [mix(a,x,t-i),mix(b,y,t-i)];
}
function train(p:Pen,b:Train,e:Edition,t:number,help:boolean,action?:Action) {
  themes.rail.sky(p,t,0);
  water(p,'rusty',t,73);
  if(e) {
    for (let i=0;i<14;i++) {
      const top=88+Math.sin(i)*4;
      rect(p,i*19,top,19,144-top,'#663448');
      rect(p,i*19,top,19,5,'#ee914b');
    }
  } else {
    rect(p,95,29,66,9,'#843f4f');
    for(const x of [100,151]) rect(p,x,37,6,61,'#94484c');
  }
  token(p,'rusty',e,128,e?62:105,2,t);
  const nodes=[[24,73],...junctions(e),[232,73]];
  const check=gap(b.rails,e);
  for(let i=1;i<nodes.length;i++) {
    const [a,c]=nodes[i-1],[x,y]=nodes[i];
    rail(p,a,c,x,y);
  }
  const dir=[[0,-1],[1,0],[0,1],[-1,0]];
  junctions(e).forEach(([x,y],i)=>{
    const sel=(help || b.ride) && check===i;
    plaque(p,x-20,y-20,40,40,sel?gold:ink); plaque(p,x-17,y-17,34,34,sel?'#ffefa0':'#72c295');
    const bend=b.rails[i];
    for (const end of [bend,(bend+1)%4]) rail(p,x,y,x+dir[end][0]*20,y+dir[end][1]*20);
    const [sx,sy]=railSign(e,i,x,y);
    sign(p,sx,sy,i+1,sel);
  });
  const last=check<0?5:check+.51;
  const move=b.ride?(action?clamp(t/(.36*last+.08)):1):0;
  const step=move*last;
  // The locomotive stops short of the first disconnected rail.
  for(let i=islands.rusty.letters[e].answer;i>=0;i--) {
    const at=step-i*.51;
    if (at<-.17) continue;
    const [x,y]=routePoint(nodes,at);
    if (i) car(p,x,y-11,t);
    else {
      rect(p,x-10,y-7,21,7,ink);rect(p,x-8,y-6,17,4,coral);
      animal(p,'rusty',x,y-6,t,1,move>0 && move<1?'run':'idle');
    }
  }
}
function chime(p:Pen,b:Sky,e:Edition,t:number,help:boolean,action?:Action) {
  themes.star.sky(p,t,0);
  const bells=chimes(e);
  const done=complete(b,e);
  for(let i=1;i<bells.length;i++) {
    const [x,y]=bells[i-1],[a,c]=bells[i];
    line(p,x,y,a,c,4,ink);
    line(p,x,y,a,c,2,b.lights[i-1]&&b.lights[i]?gold:'#968bd7');
    const mx=(x+a)/2,my=(y+c)/2;
    for(const sign of [-1,1])line(p,mx,my,mx+(e?5:-5),my+sign*4,2,cream);
  }
  if(done) {
    const [x,y]=bells[0],[a,c]=bells.at(-1)!;
    line(p,x,y,128,134,4,gold);line(p,a,c,128,134,4,gold);
  }
  bells.forEach(([x,y],i)=>{
    const swapped=action && (action.key===i || action.key+(e?-1:1)===i);
    const lift=swapped?8*Math.sin(Math.PI*clamp(t/.4)):0;
    plaque(p,x-20,y-20-lift,40,40,b.lights[i]?gold:ink);
    plaque(p,x-18,y-18-lift,36,36,b.lights[i]?'#533d8d':'#262443');
    bell(p,x,y-lift,b.lights[i],2);
    if(b.lights[i]) shine(p,x+14,y-14-lift,4);
    const sel=help && hintMove(b,e)===i;
    sign(p,x,y+30,i+1,sel);
    if(sel) marker(p,x,y-30,t);
  });
  animal(p,'fern',28,141,t,1,done?'cheer':'idle');
}
export function playPicture(p:Pen,b:Board,e:Edition,t:number,help:boolean,action?:Action) {
  if (complete(b,e) && t>=(b.kind==='rusty'?3.1:1.9)) {
    land(p,b.kind,e,t,true);
    return;
  }
  switch (b.kind) {
    case 'zig':return sled(p,b,e,t,help,action);
    case 'flick':return kite(p,b,e,t,help,action);
    case 'rusty':return train(p,b,e,t,help,action);
    case 'fern':return chime(p,b,e,t,help,action);
  }
}
