import { rect, sprite, type Pen } from '../arcade/pixels';
import { moonBridges, type ArchId, type BridgeId, type Encore } from './moonStory';
import type { MoonTrail } from './moonSave';

// Match the arcade's 256 × 144 grid. Everything, including the weather and
// the paper theatre, is redrawn from the choices on the saved bridge.
const ink = '#191537', violet = '#5e449b', dusk = '#363061', cream = '#fff2bd', glow = '#ffcc54';
const pink = '#ff7898', coral = '#d24c78', light = '#abf8ea', white = '#fffbe8';
const paint = { x:ink, i:dusk, v:violet, p:pink, r:coral, g:glow, c:cream, w:white, a:light,
  b:'#34265b', t:'#9776df', h:'#4ebfbf', l:'#7ac84e', d:'#176768', o:'#d47735', m:'#664789' };
const wood = ['#eeb069','#a95150','#662f52'];
const trim = {
  leaf: ['#aff7a3','#40be91','#1b677d'],
  shell: ['#ffe9a2','#ff7b82','#ad3a6d'],
  moon: ['#fff3b1','#ffb341','#b45146'],
};

function dot(p: Pen, x: number, y: number, color: string) {
  rect(p,x,y,1,1,color);
}
function oval(p: Pen, x: number, y: number, rx: number, ry: number, color: string) {
  for (let i=-ry; i<=ry; i++) {
    const span = Math.round(Math.sqrt(1-i*i/(ry*ry))*(rx-.35));
    rect(p,x-span,y+i,span*2+1,1,color);
  }
}
function slope(p: Pen, x: number, y: number, xx: number, yy: number, col: string, size = 1) {
  const steps = Math.max(Math.abs(xx-x), Math.abs(yy-y), 1);
  for (let i=0; i<=steps; i++) rect(p, x+(xx-x)*i/steps, y+(yy-y)*i/steps, size,size,col);
}
function sparkle(p: Pen, x: number, y: number, bright: boolean, color = cream) {
  if (!bright) return dot(p,x,y,color);
  rect(p,x-1,y,3,1,color); rect(p,x,y-2,1,5,color); dot(p,x,y,white);
}
const badge = {
  leaf: ['.......ccc.','.....ccllc.','...ccllllc.','..cllllclc.','.cllllcllc.','.clllclldc.','.cllclldc..','.clclddc...','..cddcc....','.ccc.......','c..........'],
  shell: ['..cc.cc.cc..','.cppcppcppc.','cppcppppcppc','crpcpccpcprc','crppcppcpprc','.crpcppcprc.','..crpccprc..','...cccccc...','...cgccgc...','....cccc....'],
  moon: ['...ccccc...','..cccg.....','.cccg......','cccg.......','cccg.......','cccg.......','ccccg.....c','.ccccggggcg','..cccccggg.','...gggggg..'],
};
function lantern(p: Pen, x: number, y: number, t: number) {
  rect(p,x-2,y-5,5,10,ink);
  rect(p,x-3,y-3,7,6,coral); rect(p,x-2,y-3,5,6,'#ff894e');
  rect(p,x-1,y-3,3,6,glow);
  if (Math.round(t*3+x)%4) rect(p,x,y-3,1,6,white);
  rect(p,x,y+5,1,3,glow);
}
export function backdrop(p: Pen, bridge: BridgeId, t: number, show?: Encore) {
  const sea = bridge === 'sea';
  const sky = sea ? ['#131453','#203073','#3054a5','#4977b2','#64b7cb','#ffc88e']
    : ['#27174d','#36205e','#583579','#9355a0','#e47c99','#ffbc81'];
  const tide = sea ? ['#599ec0','#327fae','#225784','#1a3b75','#142a57']
    : ['#8546a5','#56449a','#38387e','#272659','#171842'];
  sky.forEach((c,i) => rect(p,0,i*16,256,17,c));
  for (let i=0; i<86; i++) {
    const x=(i*43 + i*i*7)%256, y=3+i*23%58;
    sparkle(p,x,y,i%6===0 && Math.cos(i+t*2.8)>.03, i%2 ? light : '#f7baf2');
  }
  if (!show) {
    const x = sea ? 56 : 200;
    oval(p,x,23,20,20,sky[2]); oval(p,x,23,17,17,sky[3]);
    oval(p,x,23,14,14,glow); oval(p,x-1,22,13,13,cream);
    oval(p,x-7,18,3,2,'#ffe296'); oval(p,x+5,28,4,3,'#ffe296');
  }
  for (let i=0; i<13; i++) {
    const x = (i*67+13 + Math.floor(t*(i%2?2:3)))%300-26;
    const y = 21+(i*17)%48;
    rect(p,x,y,36,2,sky[3]); rect(p,x+5,y-2,23,2,sky[3]);
    rect(p,x+13,y-3,8,1,sky[3]); rect(p,x-6,y+3,22,1,sky[4]);
  }
  for (let i=0; i<256; i++) {
    const y = 75 + Math.sin(i*.082)*7 + Math.sin(i*.23)*3 - Math.abs(i-128)/9;
    rect(p,i,y,1,96-y,sky[2]);
    const near = 88 + Math.sin(i*.16)*3 - Math.abs(i-128)/8;
    rect(p,i,near,1,96-near,sky[1]);
  }
  for (const x of [27,49,70,174,197,219]) {
    const h = 13+(x*7)%11;
    rect(p,x-5,94-h,11,h,ink);
    for (let i=0; i<7; i++) rect(p,x-8+i,94-h-i,17-i*2,1,dusk);
    slope(p,x,85-h,x-8,93-h,sky[4]);
    rect(p,x-2,97-h,2,4,glow); rect(p,x+1,97-h,2,4,pink);
  }
  tide.forEach((c,i) => rect(p,0,94+i*10,256,10,c));
  for (let i=0; i<122; i++) {
    const x=(i*67+11)%256 + 3*Math.sin(i+t*2), y=95+(i*17)%49;
    rect(p,x,y,2+i%9,1,i%9===0 ? sky[4] : tide[Math.max(0,Math.floor((y-94)/10)-1)]);
  }
  // The frame stays still while the water below it moves.
  for (const right of [false,true]) {
    p.save(); if (right) { p.translate(256,0); p.scale(-1,1); }
    for (let j=0; j<8; j++) {
      const x=j*5, y=14-j*3+Math.sin(j*7)*3;
      oval(p,x,y,10,8,'#57408d'); oval(p,x,y-3,10,8,ink);
      rect(p,x,0,5,Math.max(0,y),ink);
      const vine = 6+j*7%14;
      rect(p,x+2,y+5,1,vine,'#29395b');
      rect(p,x+3,y+vine,2,3,'#32898a');
      rect(p,x,y+vine-4,2,3,'#46ac8b');
    }
    for (let j=0; j<9; j++) {
      const x=j*4, y=132 + j*2 + (j%2)*4;
      oval(p,x,y,8,10,ink); oval(p,x,y-3,6,6,'#195a68');
      rect(p,x-2,y-8,5,1,'#55b794');
      if (j%2===0) sparkle(p,x+3,y-7,true,pink);
    }
    p.restore();
  }
}

const face = [
  '..xxx...........xxx..','..xvtxx.......xxtvx..','.xvpppvx.....xvpppvx.',
  '.xvprrpvxxxxxvprrpvx.','.xtprrvtttttttvrrptx.','..xvvttvtttttvttvvx..',
  '...xvtvvvvvvvvvvtx...',
  '..xtvvvttvvvttvvvtx..','.xvvcccccvvvcccccvvx.','.xvccxxxccvccxxxccvx.',
  '.xvcxwwxxcccxwwxxcvx.','.xvcxwxxxcccxwxxxcvx.',
  '.xpcxxxxxcccxxxxxcpx.','.xppcxxxcxxxcxxxcppx.',
  '..xccccccxxxccccccx..','...xxcccccrcccccxx...','.....xxxxxxxxxxx.....',
];
const wing = [
  '.............xxxxxxx','..........xxxttttxx.','........xxttvvvxx...',
  '......xxtvvxxxvx....','....xxtvvxxpprx.....','..xxtvvxxppprrx.....',
  'xxtvvxxpppprrrxx....','xvvxxppprrrxxrrx....','xvxpprrxxxx..xxxx...',
  'xxpprxx..xx.........','xxprx...............','xxrx................',
];
export function loop(p: Pen, x: number, y: number, t: number, scale=1) {
  p.save(); p.translate(Math.round(x),Math.round(y + 2*Math.sin(3*t))); p.scale(scale,scale);
  for (const side of [-1,1]) {
    p.save(); p.scale(side,1);
    const lift = Math.round(Math.sin(t*8)*5);
    for (let i=0; i<wing.length; i++) {
      [...wing[i]].forEach((mark,j) => {
        if (paint[mark as keyof typeof paint]) {
          const offset = Math.round((5-lift)*j/17);
          rect(p,j+5,i-6+offset,1,2,paint[mark as keyof typeof paint]);
        }
      });
    }
    p.restore();
  }
  oval(p,0,9,6,5,ink); oval(p,0,10,5,3,violet);
  sprite(p,-10,-10,face,paint);
  rect(p,-6,6,13,2,glow); rect(p,-4,7,4,2,'#ff843c');
  rect(p,5,7,6,2,pink); rect(p,9,9,4,2,coral);
  if (t>1.18 && t<1.32) {
    for (const dx of [-7,3]) {
      rect(p,dx,-1,5,5,cream); rect(p,dx,1,5,1,ink);
    }
  }
  p.restore();
}

// Three crests sit directly above the same three labelled buttons.
export const archOrder: ArchId[] = ['leaf','shell','moon'];
function posts(p: Pen, center: number, width: number, top: number, arch: ArchId, t: number) {
  const [rim, main, shadow] = trim[arch];
  for (const x of [center-width,center+width]) {
    rect(p,x-5,top+12,11,116-top,ink); rect(p,x-3,top+13,7,113-top,wood[1]);
    rect(p,x-2,top+13,2,112-top,wood[0]);
    for (const y of [top+20,115,124]) {
      rect(p,x-5,y,11,6,ink); rect(p,x-4,y+1,9,3,main); rect(p,x-4,y+1,9,1,rim);
    }
    rect(p,x-7,126,15,6,ink); rect(p,x-6,127,13,2,shadow);
    rect(p,x-6,132,14,1,light);
    lantern(p,x,top+18,t);
  }
  for (let i=-width-6; i<=width+6; i++) {
    const y = top + 11*Math.pow(i/width,2), x=center+i;
    rect(p,x,y-2,1,15,ink); rect(p,x,y,1,11,shadow);
    rect(p,x,y+1,1,3,main); rect(p,x,y,1,1,rim);
    if (i%6===0) rect(p,x,y+6,1,2,rim);
  }
  oval(p,center,top+3,11,11,ink); oval(p,center,top+3,9,9,main);
  oval(p,center,top+3,8,8,shadow); oval(p,center,top+3,7,7,ink);
  sprite(p,center-5,top-2,badge[arch],paint);
}

function bridges(p: Pen, t: number, bridge: BridgeId, wet?: ArchId) {
  loop(p,128,23,t,2);
  archOrder.forEach((arch,i) => {
    const x=43+i*85;
    posts(p,x,34,60,arch,t);
    if (moonBridges[bridge].arches[arch]) {
      const angle = 2*Math.sin(t*5+i);
      for (let j=0; j<4; j++) {
        const y=94+j%2*12, xx=x+[-19,-10,19,10][j];
        sparkle(p,xx,y+angle,(t+j)%2 < 1,cream);
      }
      rect(p,x-24,118,48,4,ink);
      rect(p,x-24,118,48,2,trim[arch][0]);
      for (let j=0; j<6; j++) rect(p,x-22+j*8,125,7,1,trim[arch][1]);
    } else {
      for (let j=0; j<12; j++) {
        const xx=x-21+(j*17)%44;
        const y=96+Math.floor((t*46+j*7)%25);
        slope(p,xx,y,xx-2,y+5,light,wet===arch ? 2 : 1);
      }
      for (const [dx,h,a] of [[-14,90,8],[0,85,12],[14,91,8]]) {
        oval(p,x+dx,h,a,8,ink); oval(p,x+dx,h-1,a-1,7,'#98a3c9');
        oval(p,x+dx,h,a-1,5,'#535685');
      }
      rect(p,x-18,91,37,7,'#535685'); rect(p,x-18,97,37,2,ink);
      if (wet===arch) {
        for (let j=0; j<3; j++) rect(p,x-19+j*13,123,8,2,light);
      }
    }
  });
}

const digits = ['','010110010010111','111001111100111','111001111001111',
  '101101111001001','111100111001111','111100111101111','111001001001001','111101111101111'];
function number(p: Pen, x: number, y: number, n: number) {
  rect(p,x-6,y-7,13,15,ink);
  [...digits[n]].forEach((v,i)=>{if (v==='1') rect(p,x-3+2*(i%3),y-5+2*Math.floor(i/3),2,2,cream);});
}

// Each folded paper bat hangs from one hook. Gold with a small ribbon means
// the player supplied it, lavender means Loop hung it before the trip.
function bat(p: Pen, x: number, y: number, fresh: boolean, lift: number, lit=false) {
  const [top,base,shade] = fresh ? [cream,glow,'#ee753f'] : ['#eedbff','#c893f0',violet];
  if (lit) oval(p,x,y+4,13,11,'#fff6a5');
  for (const side of [-1,1]) {
    p.save(); p.translate(x,Math.round(y)); p.scale(side,1);
    for (let i=2; i<=10; i++) {
      const start = 1 - Math.floor(i*lift/11), end = 10 - Math.floor(i/2) - (i%4===1?2:0);
      rect(p,i,start,1,end-start+1,ink); rect(p,i,start+1,1,end-start-1,base);
      if (i<10) dot(p,i,start+1,top);
      dot(p,i,end-1,shade);
    }
    p.restore();
  }
  sprite(p,x-5,y+1,['.xx.....xx.','.xox...xox.','.xogxxxgox.','.xgggggggx.','.xgwxgxwgx.','.xgxxgxxgx.','..xggoggx..','...xxxxx...'],
    { x:ink, g:top, o:shade, w:white });
  if (fresh) {
    rect(p,x-3,y-1,7,3,ink); rect(p,x-2,y,5,1,coral);
  }
}
function hanging(p: Pen, t: number, total: number, filled: number, group: number, count: boolean, wave: number, done: boolean) {
  const gap = Math.min(34,218/total), used = filled+group, extra = used-total;
  for (let i=0;i<total;i++) {
    const x=Math.round(128+(i-(total-1)/2)*gap), n=i-filled+1;
    const active = n>0 && n<=wave;
    rect(p,x-1,38,3,23,ink); rect(p,x,38,1,22,cream);
    if (i>=used) {
      // Open J hooks, visible even when the sky and extra art are muted.
      oval(p,x,64,11,11,ink);
      rect(p,x,56,3,13,cream); rect(p,x-6,68,8,3,cream);
      rect(p,x-7,64,3,6,cream);
      if (count) sparkle(p,x+6,58,true,light);
    } else {
      const phase = Math.max(0,t-(n-1)*.15);
      const open = active ? Math.max(0,Math.sin(phase*10)*6) : 0;
      const drop = n>0 && !done ? 15*Math.max(0,1-phase*3) : 0;
      bat(p,x,57+drop,n>0,(done ? 5 : 1)+open,active);
    }
    if (!done && count && n>0) number(p,x,85,n);
  }
  if (extra > 0) {
    const w=extra*22+12;
    rect(p,128-w/2,120,w,5,ink); rect(p,128-w/2+5,125,w-10,4,ink);
    rect(p,128-w/2,121,w,2,wood[0]); rect(p,128-w/2+8,124,w-16,3,wood[1]);
    for (let i=0; i<extra; i++) bat(p,128+(i-(extra-1)/2)*22,110,true,2);
  }
}

function flower(p: Pen, x: number, y: number, color: string, size: number) {
  for (const [dx,dy] of [[-1,-1],[1,-1],[0,1]]) {
    oval(p,x+dx*size,y+dy*size,size+1,size+1,ink);
    oval(p,x+dx*size,y+dy*size,size,size,color);
  }
  oval(p,x,y,size,size,glow); rect(p,x-1,y-1,2,2,cream);
}

export function moonPerformance(p: Pen, t: number, encore: Encore, wave: number, lift=0) {
  const rise = Math.min(1,t*1.6);
  if (encore === 'flowers') {
    for (let x=54; x<=202; x+=4) {
      const y=79+Math.sin(x*.17)*3;
      rect(p,x,y,5,5,ink); rect(p,x,y,5,3,'#7ddb88');
    }
    for (let i=0; i<7; i++) {
      const x=59+i*23, y=84+Math.round((i%2 ? 32 : 17)*rise);
      rect(p,x-1,80,3,y-80,'#4eba83');
      slope(p,x,y-6,x-7,y-12,'#96f9ac',2);
      slope(p,x,y-8,x+6,y-14,'#469b72',3);
      if (i%2 && (i+1)/2 <= wave) flower(p,x,y,pink,Math.round(4+2*rise));
      else {
        oval(p,x,y,4,6,ink); oval(p,x,y,3,5,i%2 ? '#ff9360' : '#c49ee9');
        rect(p,x,y,1,4,cream);
      }
    }
  } else if (encore === 'splashes') {
    const y=100+Math.round((1-rise)*34 + Math.sin(4*t)*2);
    for (let i=0; i<3; i++) {
      const x=135+i*7, yy=y-3-i*3;
      rect(p,x,yy,13,18-i*3,ink); rect(p,x+1,yy+1,12,16-i*3,'#60c9e9');
    }
    slope(p,154,y-6,148,y-17,ink,6); slope(p,154,y-6,165,y-14,ink,6);
    slope(p,155,y-5,150,y-16,light,3); slope(p,155,y-5,165,y-12,light,3);
    oval(p,117,y,23,15,ink); oval(p,117,y-1,21,13,'#55b9e1');
    oval(p,117,y+6,19,6,cream); rect(p,96,y+3,13,2,ink);
    rect(p,105,y-4,5,6,ink); rect(p,106,y-3,2,2,white); rect(p,107,y+3,5,2,pink);
    slope(p,123,y+3,131,y+9,'#32769e',5); slope(p,119,y-7,125,y-12,light,2);
    for (let i=0;i<wave;i++) {
      const x=i===0 ? 76 : 181;
      oval(p,x,112,7,8,ink); oval(p,x,112,6,7,light);
      slope(p,x-5,111,x,99,light,2); slope(p,x+5,111,x,99,light,2);
      rect(p,x-1,105,3,7,white); rect(p,x-4,111,2,4,white);
      oval(p,x,121,12,1,light);
    }
  } else {
    const ring = encore === 'rings';
    const x=128, y=90 - lift + Math.round((1-rise)*25);
    oval(p,x,y,17,17,ink); oval(p,x,y,16,16,glow);
    oval(p,x-2,y-2,13,13,cream);
    if (ring) {
      for (let i=-12;i<=12;i++) {
        const half = Math.round(15*Math.sqrt(1-i*i/144)), shift = Math.round(2*Math.sin(i+t*3));
        rect(p,x-half+shift,122+i,2*half,1,i%4 ? '#ffb552' : '#ffe5a0');
      }
      for (let i=0; i<wave; i++) {
        const xx = x+[-38,38,-70,70][i], yy=118+(i>1 ? -10 : 6);
        oval(p,xx,yy,13,5,light); oval(p,xx,yy,10,3,'#372562');
      }
    } else {
      oval(p,x+5,y-4,12,12,'#263671');
      const star = ['.....c.....','....ccc....','....cgc....','ccccgggcccc','.cgggggggc.','..cgggggc..','..cgggggc..','..cggcggc..','.cgcc.ccgc.','.cc.....cc.'];
      for (let i=0; i<wave; i++) {
        const xx=128+(i-(wave-1)/2)*32;
        sprite(p,xx-5,116+Math.round(2*Math.sin(t*6+i)),star,paint);
        rect(p,xx-6,130,12,1,glow); rect(p,xx-3,133,6,1,cream);
      }
    }
  }
}


export function drawMoon(p: Pen, frame: MoonTrail, t: number, quiet = false) {
  const { bridge, step, arch, wet, group=0, count=false, wave=0 } = frame;
  const slot = arch && moonBridges[bridge].arches[arch], done=step==='show';
  if (quiet) rect(p,0,0,256,144,'#122241');
  else backdrop(p,bridge,t,done && slot ? slot.encore : undefined);
  if (!slot || step==='arch') return bridges(p,t,bridge,wet);
  posts(p,128,114,25,arch,t);
  loop(p,bridge === 'pond' ? 40 : 216,14,t);
  if (done) moonPerformance(p,t,slot.encore,wave);
  hanging(p,t,slot.hooks,slot.filled,group,count,wave,done);
  if (!done && slot.filled+group <= slot.hooks) {
    // A small boat waits below the count.
    const x=128+Math.round(Math.sin(t*2)*7), y=112;
    slope(p,x,y,x,y-15,ink,2);
    for (let i=0; i<12; i++) rect(p,x+2,y-13+i,i,1,cream);
    for (let i=0; i<7; i++) rect(p,x-16+i,y+i,33-i*2,1,i<2 ? glow : wood[1]);
    rect(p,x-20,y+8,39,1,light);
  }
}
