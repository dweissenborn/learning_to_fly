import { gull } from '../arcade/gull';
import { rect, sprite, type Pen } from '../arcade/pixels';
import type { Crew, Mark } from './sealStory';

type Stage = { windows: readonly Mark[]; crew?: Crew; open?: Mark; show?: boolean; sent?: boolean; delivering?: boolean };
const ink = '#141633', pearl = '#fffbe4', gold = '#ffd350', pink = '#ff637b', sea = '#57e4de';
const paint = { k:ink, w:pearl, y:gold, p:pink, t:sea, a:'#cce3fc', b:'#859cbe', d:'#4c5b87',
  c:'#fff5a7', r:'#a22e58', h:'#ffb89c', g:'#ff9136', f:'#286690', s:'#5675af', n:'#3c336d' };
const ease = (t:number) => .5 - .5 * Math.cos(Math.max(0,Math.min(1,t))*Math.PI);

function oval(p:Pen,x:number,y:number,rx:number,ry:number,color:string) {
  for (let i=-ry;i<=ry;i++) {
    const half = Math.round(rx*Math.sqrt(1-(i/(ry+.3))**2));
    rect(p,x-half,y+i,half*2+1,1,color);
  }
}
function place(p:Pen,x:number,y:number,scale:number,left=false) {
  p.save();
  p.translate(Math.round(x),Math.round(y));
  p.scale(left ? -scale : scale,scale);
}

export function drawSkip(p:Pen) {
  gull.hero(p,2,2,'idle',0);
}

// A little folded letter flies into the same spot the paper moon hangs.
// It stays below the sill so the window count never changes in flight.
function post(p:Pen,x:number,y:number,t:number) {
  const flight=ease(t/1.25);
  const left=Math.round(30+(x-30)*flight), top=Math.round(y+6*(1-flight)-11*Math.sin(flight*Math.PI));
  for(let i=0;i<3;i++) {
    const px=left-13-i*5;
    rect(p,px,top+3-i*3,3,1,i===2 ? gold : pearl);
  }
  sprite(p,left-11,top-8,[
    'kkkkkkkkkkkkkkkkkkkkkkk',
    'kywwwwwwwwwwwwwwwwwwwyk',
    'kwkycccccccccccccccykwk',
    'kwwkycccccccccccccykwwk',
    'kwwwkycccccccccccykwwwk',
    'kwwwwkycccccccccykwwwwk',
    'kwwwwwkyccnnnccykwwwwwk',
    'kwwwwwwkknyyynkkwwwwwwk',
    'kwwwwwkynyyyyynykwwwwwk',
    'kwwwwkyyynyyynyyykwwwwk',
    'kwwwkyyyyynnnyyyyykwwwk',
    'kwwkyyyyyyyyyyyyyyykwwk',
    'kwkyyyyyyyyyyyyyyyyykwk',
    'kyyyyyyyyyyyyyyyyyyyyyk',
    'kkkkkkkkkkkkkkkkkkkkkkk',
  ],paint);
}

function paperMoon(p:Pen,mx:number,my:number,sent?:boolean) {
  oval(p,mx,my,18,18,'#ab6a9c'); oval(p,mx,my,16,16,'#fba272');
  oval(p,mx,my,14,14,gold); oval(p,mx,my-1,13,12,pearl);
  for(let i=0;i<=13;i++) {
    rect(p,mx-13+i,my+i-1,13-i,1,'#fff19d');
    rect(p,mx,my+i-1,13-i,1,'#ffdc71');
  }
  rect(p,mx-1,my-16,3,3,'#ffb959');
  rect(p,mx-7,my-6,3,2,'#ffe6ae');rect(p,mx-3,my-8,2,1,'#ffe6ae');
  rect(p,mx,my-13,1,13,'#ffec92'); rect(p,mx,my-1,13,1,'#fff19d');
  if(sent) sprite(p,mx-9,my-5,[
    '.......n..n.......','..nnn..nnnn..nnn..','.nnnnnnnwwnnnnnnn.',
    'nnnnnnnnnnnnnnnnnn','n...nnnnnnnnnn...n','.....n.nnnn.n.....','........nn........',
  ],paint);
}

// Stage flats from Gull Island. The folded paper moon hangs by a thread.
function cove(p:Pen,t:number,sent?:boolean,delivering?:boolean) {
  const sky = ['#231f5c','#302d78','#4e418f','#7a52a4','#c171a7','#ff9a88','#fbb177'];
  sky.forEach((c,i)=>rect(p,0,30+i*8,256,9,c));
  for(let i=0;i<53;i++) {
    const x=18+(i*83+11*i*i)%223, y=36+(i*i*3+i*11)%31;
    rect(p,x,y,1,1,i%3===0 ? '#978be1' : '#e9bfe7');
  }
  for(let i=0;i<14;i++){
    const x=t*1.5+i*43%217, y=59+(i*11)%24;
    rect(p,x,y,9+i%4*7,1,'#ef92b5'); rect(p,x+7,y-1,9,1,'#ef92b5');
  }
  const mx = 193+Math.round(Math.sin(t*2)), my = 57;
  rect(p,mx,30,1,17,'#ffe7a0');
  if (delivering && t<1.25) post(p,mx,my,t);
  else if (delivering && t<1.75) {
    // The folded paper opens from the centre, already hanging on its line.
    p.save();
    p.translate(mx,my);
    const open=ease((t-1.25)*2);
    p.scale(.28+.72*open,.52+.48*open);
    paperMoon(p,0,0,sent);
    p.restore();
  } else paperMoon(p,mx,my,sent);
  for(let i=0;i<64;i++){
    const y=78+Math.round(3*Math.cos(i*.26)+2*Math.sin(i*.56));
    rect(p,i*4,y,4,86-y,'#544682');
  }
  for(let i=0;i<5;i++) rect(p,0,85+i*6,256,7,['#7170a8','#4c5797','#374a8a','#2b3775','#30295e'][i]);
  for(let i=0;i<84;i++){
    const drift=Math.sin(i+t*3)*2;
    rect(p,3+(i*47)%241+drift,86+(i*7)%24,2+i%7,1,i%2 ? '#978cd2':'#6991cf');
    if(i<22) rect(p,mx+drift-i*3%17,85+i,4+i%11,1,i%3 ? '#ffbc82':pearl);
  }
  sprite(p,40,51,[
    '.....k','....kpk','...kpppk','..krrrrrk','..kkkkkkk','...kycsk','...kycsk',
    '..kkgggkk','..kkkkkkk','...kwwbk','...kwwbk','...kpprk','...kpprk',
    '..kppprrk','..kwkwabk','..kwwwabk','..kwwwabk','..kppprrk','..kppprrk',
    '.kppppprrk','.kwwwaabbk','.kwwkaabbk','.kwwkaabbk','kwwwwaaabbk',
  ],paint);
  for(const side of [0,1]) {
    place(p,side?256:0,0,1,!!side);
    for(let i=0;i<19;i++) {
      const y=72+Math.round((i-9)**2*.19)+i%3;
      rect(p,i*4,y,4,97-y,'#383565');rect(p,i*4,y,4,2,'#8d81ae');
      rect(p,i*4,y+3,2,9,'#514e84'); rect(p,i*4,94+i%3,5,1,'#b79ee0');
    }
    p.restore();
  }
  const fir = ['...t','...tt','..ftt','..fft','..fttf','.ffttf','.fffftf','fffffff','...k'];
  for(const x of [205,211,224,230]) sprite(p,x,63+x%5,fir,{...paint,t:'#4ea5a3'});
  sprite(p,213,63,['...rrr','..rpppr','.rhhpprr','rhhhhpppr','kwcadbakk','kwykdkabk','kwcabdbkk','kaakdkabk'],paint);
  for(const [y,color] of ['#ffd580','#c97258','#823955','#5f304e','#341b46'].entries()){
    rect(p,0,108+y*6,256,7,color);
    rect(p,0,109+y*6,256,5,['#ee9857','#c96855','#8f4355','#773955','#4b284d'][y]);
  }
  for(let i=1;i<12;i++)for(let y=0;y<27;y++){
    const x=8+i*20+(i-6)*y*.16;
    rect(p,x,108+y,1,1,'#763653');
    if(y%6===2)rect(p,x+3,y+108,4,1,'#fdad6c');
  }
  rect(p,0,136,256,8,ink);rect(p,0,136,256,2,'#e98951');
  for(let x=8;x<256;x+=16) rect(p,x,139,4,2,gold);
}

const sun = [
  '....k....','.k.....k.','..kkkkk..','..kyyyk..','k.kyyyk.k','..kyyyk..','..kkkkk..','.k.....k.','....k....',
];
const star = [
  '....k....','...kyk...','...kyk...','kkkyyykkk','.kyyyyyk.','..kyyyk..','..kykyk..','.kyk.kyk.','.kk...kk.',
];

function rail(p:Pen,stage:Stage,t:number,contrast:boolean) {
  const {windows,open,show}=stage;
  const width=windows.length>5 ? 27 : 34;
  const first=128-width*(windows.length-1)/2;
  rect(p,0,0,256,34,ink);rect(p,0,2,256,29,'#73394a');
  rect(p,0,30,256,2,'#de7545');rect(p,0,2,256,1,gold);
  const count=windows.filter(m=>m===open).length;
  const lights:number[]=[];
  windows.forEach((mark,i)=>{
    const x=Math.round(first+width*i), chosen=mark===open;
    const rise=chosen ? ease((t-lights.length*.1)*2.5) : 0;
    const frame=contrast ? '#fff' : chosen ? gold : '#efa86b';
    const w=width-2, left=x-w/2;
    rect(p,left,2,w,29,ink);rect(p,left+1,3,w-2,27,frame);
    rect(p,left+2,4,w-4,25,'#623756');rect(p,left+3,5,w-6,23,contrast?'#fff':'#f9ead6');
    if(chosen){
      const glow=mark==='sun' ? '#ad4439' : '#4a3694';
      const gap=Math.round((w-6)*rise);
      rect(p,x-Math.floor(gap/2),5,gap,23,contrast?'#000':glow);
      if(show){
        // Spread the beams over the boards so even a short group has room for two performers.
        const xx=128+(lights.length-(count-1)/2)*Math.min(56,144/Math.max(1,count-1));
        lights.push(xx);
        p.save(); p.globalAlpha=rise*(contrast?.23:.19);
        for(let j=0;j<81;j++){
          const r=7+j*.11;
          rect(p,x+(xx-x)*j/80-r,34+j,r*2,1,mark==='sun' ? '#fff081' : '#91dcff');
        }
        p.restore();
        if(mark==='sun' && rise>0){
          oval(p,xx,118,21,6,'#f68a33');oval(p,xx,117,19,5,gold);oval(p,xx,116,15,3,pearl);
        }
      }
    }
    place(p,x-9,8,2);
    sprite(p,0,0,mark==='sun'?sun:star,chosen && rise>.5 ?
      {...paint,k:pearl} : {...paint,y:'#ffa72d'});
    p.restore();
  });
  for(const side of [0,1]) {
    place(p,side ? 256 : 0,0,1,!!side);
    const sideTrim=Math.floor(first-width/2);
    for(let i=16;i<sideTrim;i++){
      const y=6+Math.round(19*Math.cos((i-16)/(sideTrim-16)*Math.PI*.5));
      rect(p,i,4,1,y,'#ad2759');rect(p,i,y+1,1,3,'#e64a65');rect(p,i,y+4,1,1,gold);
    }
    for(let i=0;i<135;i++) {
      const w=i<34 ? 17 : Math.round(i<85 ? 10+15*((85-i)/51)**2 : 10+(i-85)*.18);
      rect(p,0,i,w+2,1,ink);rect(p,0,i,w,1,'#8f2252');
      rect(p,1,i,w*.32,1,'#e44367');rect(p,w*.56,i,w*.34,1,'#bf2759');
      rect(p,w-2,i,2,1,'#ff8266');
    }
    rect(p,0,82,13,5,'#d47139');rect(p,0,83,13,2,gold);
    rect(p,7,82,5,4,pearl);rect(p,8,82,3,4,'#ff9956');
    rect(p,13,85,2,10,gold);rect(p,12,93,4,6,'#fc904c');
    p.restore();
  }
  return lights;
}

const bird = [
  '........kkkkkk....','......kkwwwwwwk...','.....kwwwwwwwwwk..',
  '.....kwwwwwwkkwk..','.....kwwwwwwkwwkk.','.....kwwwwwwwwggyk',
  '.....kwwwwwphhgggk','.....kwwwwwwwwkkk.','....kwwwwwwwwwk...',
  '....kwwwwwwwwwk...','kk.kwwwwwwwwwwk...','kdkawwwwwwwwwwk...',
  '.kkbaawwwwwwwak...','..kkbbbaaaaabk....','....kkkkkkkkk.....',
];
const pup = [
  '.....kkkkkkk.....','...kkwwwwwwwkk...','..kwwaaaaaaaabk..','.kwwaaaaaaaaabbk.',
  '.kwaaabaaaaabaabk','kawakkkaaaakkkabk','kwaakwwaaaakwwabk','kbaakkkawaakkkabk',
  'kbawwawwwwwawwabk','kahhwwwkkkwwwhhak','.kbawwwwkwwwwabk.','..kdawwkpkwwabk..',
  '..kbaawwwwwwaabk.','..kdaawwwwwwaabk.','..kdbaawwwwaabbk.','...kdbbaaaabbdk..',
  '....kkkkkkkkkk...',
];

function chick(p:Pen,x:number,y:number,left:boolean,t:number,sitting=false) {
  const flap = Math.floor(t*6)%4;
  place(p,x,y,2,left);
  if(!sitting) {
    rect(p,6,-4,1,4,'#c56532');rect(p,10,-4,1,4,'#c56532');
    rect(p,6,-1,3,1,gold);rect(p,10,-1,3,1,gold);
  }
  sprite(p,-1,-17,bird,paint);
  const wing = flap===0 ? ['..kkkk','..kwwwk','.kwwaak','.kwwabk','kkwabbk','kddbbk','.kkkk']
    : ['......kkk','....kkwwwk','...kwwwwak','.kkbwaaabk','kddbbaabk','.kkkkkkk'];
  sprite(p,-2,flap===0?-12:-9,wing,paint);
  rect(p,9,-9,5,1,left?'#d04469':'#147f8e');
  p.restore();
}
function littleSeal(p:Pen,x:number,y:number,t:number) {
  place(p,x,y,2);
  sprite(p,-8,-17,pup,paint);
  for(const side of [-1,1]){
    place(p,side*5,-4,1,side<0);
    const high = Math.floor(t*4+side)%4===0;
    sprite(p,0,high?-5:-1,high ? ['....kk','...kak','..kaak','.kabk','kabk','.kk'] : ['kkk','kaakk','kbabk','.kkk'],paint);
    p.restore();
  }
  p.restore();
}
function skip(p:Pen,x:number,y:number,t:number,pose:'idle'|'cheer'|'run',scale=3,left=false) {
  place(p,x,y,scale,left);
  gull.hero(p,-10,-20,pose,Math.floor(t*9)); p.restore();
}
function shadow(p:Pen,x:number,w:number) {
  oval(p,x,120,w,3,'#72344f');
}
function waiting(p:Pen,crew:Crew|undefined,t:number) {
  const bob=Math.round(2*Math.sin(t*Math.PI*2));
  if(crew!=='gulls') {
    const x=crew?85:44, pupX=crew?166:88;
    shadow(p,x,23);shadow(p,pupX,19);
    skip(p,x,119,t,'idle',crew ? 3 : 2);littleSeal(p,pupX,120-bob,t);
  }
  if(crew!=='seals'){
    const x=crew?89:166, xx=crew?168:208;
    shadow(p,x,18);shadow(p,xx,18);
    chick(p,x-16,119+bob,false,t);chick(p,xx+16,119-bob,true,t+.4);
  }
}

function slide(p:Pen,t:number,lights:number[]){
  const lead=ease((t-.45)/2.1), chase=ease((t-.85)/2.3);
  const x=88+(Math.max(...lights)-86)*lead;
  const xx=38+(Math.max(72,Math.min(...lights))-38)*chase;
  for (const [i,u] of [x,xx].entries()) {
    const step=i?chase:lead;
    for (let j=0;j<6;j++) {
      const dx=(step*14+j)%6;
      rect(p,u-12-dx*3,114+j*2,3+dx*2,1,j%2 ? gold:pearl);
      if(step>.05 && step<.99)rect(p,u-dx*5,115-j*2,2,2,pearl);
    }
    oval(p,u,120,i?21:27,3,'#ab522d');oval(p,u,118,i?20:26,3,gold);
  }
  skip(p,x,117-8*Math.sin(lead*Math.PI*2)**2,t,t>2.7?'cheer':'run');
  skip(p,xx,117-5*Math.sin(chase*Math.PI),t,'run',2,true);
}

function nest(p:Pen,t:number,lights:number[]){
  const lo=Math.min(...lights), hi=Math.max(...lights);
  for(const side of [0,1]){
    const u=ease((t-.35-side*.4)/1.7);
    const x=side?hi+4:lo-4, y=115-15*Math.sin(u*Math.PI);
    const xx=x+(side?15:-15)*(1-u);
    oval(p,x,117,19,6,'#af5535'); oval(p,x,116,18,5,gold);
    const egg=x+(side?-8:8);
    oval(p,egg,111,7,8,'#cc764b');oval(p,egg,111,6,7,pearl);
    rect(p,egg+1,112,2,1,'#ffc276');rect(p,egg-3,115,2,1,'#ffc276');
    chick(p,xx+(side?16:-16),y,!!side,t,true);
    for(let i=-2;i<=2;i++) rect(p,x+i*6,117+Math.abs(i)%2,5,1,'#fff396');
  }
}

// Each gull lifts one half of the paper heart. The feathered tips meet in the middle.
const wing = [
  '....kkkkkkkk......','..kkwwwwwwwwkk....','.kwwhpppppppwwkk..',
  'kwwhpyypppppppwwk.','kwhpypppppppppphwk','kwppppppppppppppww',
  'kwpppppppppppppppp','kwpppppppppppppppp','kwappppppppppppppp',
  '.kwaappppppppppppp','.kwwaahppppppppppp','..kbwwaahppppppppp',
  '...kbwwwaahppppppp','....kbwwwabahrpppp','.....kkawwabbahrpp',
  '.......kbwwaabbahr','........kkbwwaabba','..........kkbwwaab',
  '............kkbwwa','..............kkbw','................kk',
];
function heart(p:Pen,t:number) {
  const join=ease((t-.5)/1.65);
  for(const side of [-1,1]){
    const x=128+side*(54+20*(1-join));
    const lift=Math.sin(join*Math.PI);
    shadow(p,x,22);
    const foot=119-11*lift;
    if(t>.35){
      // Extend the feathered shoulder up to the leading edge as the wings unfold.
      const top=85-27*join;
      const span=Math.round(foot-top-20);
      for(let i=0;i<span;i++){
        const a=i/span, y=top+12+i;
        const u=x-side*(21-19*a), w=8+Math.round(4*Math.sin(Math.PI*a));
        rect(p,u-w,y,w*2,1,ink);
        rect(p,u-w+2,y,w*2-4,1,pearl);
        for (let j=0;j<3;j++) {
          const tip=i-6*j;
          if(tip>0 && tip<14) rect(p,u-side*(w-2-tip*.4),y,2,1,paint.b);
        }
      }
      place(p,x-side*18,top,2,side>0);
      sprite(p,0,0,wing.slice(0,3+Math.round(18*ease((t-.35)/1.4))),paint);
      p.restore();
    }
    chick(p,x+side*16,foot,side>0,t);
  }
}
const fish = [
  '.......gggk......','....kkkgyykkk....','k..kyygyyyyyyk...',
  'kgkyyyyyyywwyyk..','kggyygyyyykwyykk.','.kgyyyyyyykkyyyyk',
  'kgggwwggyyyyyggk.','kgkkwwwwwwwwwwk..','k...kkkwwwwkkk...',
  '.......kgggk.....','........kkk......',
];
function sneeze(p:Pen,t:number) {
  const wind=ease((t-.45)/.82), pop=ease((t-1.32)/.33);
  const flight=ease((t-1.45)/1.55);
  shadow(p,74,25);shadow(p,186,20);
  skip(p,74-10*wind+12*pop,119,t,pop>0?'cheer':'idle');
  littleSeal(p,186,120-12*Math.sin(flight*Math.PI),t);
  if(t>1.42) {
    for(let i=0;i<9;i++){
      const rise=((t-1.42)*.75+i*.13)%1;
      const x=99+(15+i*2)*rise, y=98-(i-1)*rise*5;
      rect(p,x,y,2,2,i%2?pearl:sea);
    }
    place(p,104+38*flight,96-20*flight-22*Math.sin(flight*Math.PI),flight>.15?2:1);
    sprite(p,-8,-5,fish,paint); p.restore();
  }
}

export function drawSeal(p:Pen,stage:Stage,t:number,contrast:boolean) {
  cove(p,t,stage.sent,stage.sent && stage.delivering);
  const lights=rail(p,stage,t,contrast);
  if(!stage.show || !stage.crew || !lights.length) return waiting(p,stage.crew,t);
  if(stage.open==='sun') return stage.crew==='seals' ? slide(p,t,lights) : nest(p,t,lights);
  if(stage.crew==='seals') sneeze(p,t);
  else heart(p,t);
}
