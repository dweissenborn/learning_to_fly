import { fern, flick, rusty, zig } from './postPals';
import { type Pen, type Theme, rect, sprite } from './pixels';

const milk = '#fff8d8', ink = '#281e46', gold = '#ffcc48', teal = '#227080';
const u = (t:number) => Math.max(0,Math.min(1,t));
const lift = (t:number) => 1-(1-u(t))**3;
const palettes = {
  cape: ['#3481cd','#409edf','#54b9ec','#83d4f0','#c5f1ef','#ffe9c2','#4bb9cb','#2ca2b0','#288ba8'],
  fossil: ['#975a9d','#dc7291','#fa9674','#ffba73','#ffdc93','#fac798','#efad80','#cd7365','#872e53'],
  rail: ['#34a8c1','#5cbfd1','#95e3d7','#b8efc4','#f7ed97','#aad777','#7ac06e','#569863','#32756d'],
  star: ['#1a1849','#322868','#3b429c','#665ac1','#7684d1','#9a98d8','#9bcada','#4b84b2','#245d91'],
};
function far(p:Pen,id:keyof typeof palettes,t:number,pan:number) {
  const shift = pan*.08;
  palettes[id].forEach((color,i) => rect(p,0,16*i,256,16,color));
  if (id==='star') {
    for (let i=0;i<128;i++) {
      const h = Math.round(15+8*Math.sin(.12*i+t*.85)+6*Math.cos(.2*i));
      const y = 15+Math.cos(i*.048+t*.44)*11;
      rect(p,i*2,y,2,h,'#38ffcf22'); rect(p,i*2,y+h,2,3,'#7dffff42');
    }
    for (let i=0;i<67;i++) {
      const x = (3+i*71-shift+256)%256, y = i*i%81+2;
      const glow = i%7===0;
      rect(p,x,y,glow?3:1,1,milk);
      if (glow) rect(p,x+1,y-1,1,3,milk);
    }
  }
  const moon = id==='star', x = (id==='fossil'?69:205)-shift;
  for (const [j,w] of [16,26,32,36,38,40,40,40,38,36,32,26,16].entries()) {
    rect(p,x-w/2,18+j*3,w,3,moon?'#fff1ce':milk);
    if (moon && j<11) rect(p,x-w/2+4,18+j*3,w-3,3,palettes.star[2]);
  }
  if (moon) return;
  for (let i=0;i<6;i++) {
    const cx = (i*69+340+Math.floor(t*(i%2?3:6))-shift)%340-58, cy = 8+((i*19)%63);
    const c = id==='fossil'?'#ffe5c1':milk;
    rect(p,cx,cy+8,55,2,c); rect(p,cx+7,cy+4,27,4,c); rect(p,cx+13,cy,14,4,c);
    rect(p,cx+38,cy+6,7,2,c); rect(p,cx+17,cy+10,28,2,'#efeee57a');
  }
}
function hero(p:Pen,draw:Theme['hero'],t:number,x:number,feet:number) {
  p.save();
  p.translate(Math.round(x),Math.round(feet));
  p.scale(3,3);
  draw(p,-10,-20,t>1.4?'cheer':t<.65?'run':'idle',Math.floor(8*t));
  p.restore();
}

const windsock = ['..rrrrwwwrrrwwwrrr','..rrrrwwwrrrwwwrrr','..rrrrwwwrrrwwwrrr','..rrrww','..r'];
export const cape:Theme = {
  turf:['#e0ff86','#85d249','#40975d','#1b5162'],
  hero:flick,
  sky(p,t,pan) {
    far(p,'cape',t,pan);
    const shift = pan*.24;
    for (const [j,h] of [11,23,34,43,36,14,19,14,25,30,15,13,19,6].entries()) {
      const x = j*24-shift;
      rect(p,x,101-h,29,h,'#498fa1'); rect(p,x+4,98-h,25,6,'#57bbb0');
      rect(p,x+21,101-h,8,h,'#347e99');
    }
    for (const i of [0,1,2]) {
      const x = 33+i*93-shift, y = [56,70,45][i];
      rect(p,x,y,11,37,milk); rect(p,x+7,y,4,37,'#eeb471');
      rect(p,x-3,y-5,17,6,'#d7534c'); rect(p,x+1,y-9,9,4,'#df5b4c');
      rect(p,x+3,y+15,4,5,teal);
      const a = Math.floor((t*.82+i)*9)/9;
      for (let arm=0;arm<4;arm++) {
        const angle = a+arm*Math.PI/2;
        for(let k=0;k<17;k++) rect(p,x+4+Math.cos(angle)*k,y+Math.sin(angle)*k,k<6?1:3,k<6?1:4,k<6?'#884d55':milk);
      }
      rect(p,x+4,y,4,4,'#884d55');
    }
    for (let i=0;i<23;i++) rect(p,(i*39+Math.round(t*6))%272-17,103+i**2%41,6+i%10,2,'#9fecec');
    for (const sign of [-1,1]) {
      for(let i=0;i<25;i++) {
        const x = (sign<0?0:254)-sign*i*3, y=103+i*2+Math.sin(.42*i)*7;
        rect(p,x,y,4,50,'#3c905b'); rect(p,x,y,4,5,'#aedc5f');
        if (i%4===1) rect(p,x+Math.sin(t*4+i),y-3,3,3,i%3?'#ff9257':milk);
      }
    }
    rect(p,16,63,2,50,teal);
    sprite(p,16,61+Math.sin(t*4),windsock,{r:'#de4c45',w:milk});
  },
  delivery(p,t,total,item) {
    const h = Math.round(lift(t*.58)*55);
    rect(p,0,113,91,31,teal); rect(p,0,110,91,8,'#a5d747');
    const kx = 111+h*1.78, ky = 89-h;
    for (let i=0;i<64;i++) rect(p,51+(kx-51)*i/64,85+(ky-62)*i/64,3,1,ink);
    hero(p,flick,t,41,110);
    for (let i=-14;i<=14;i++) {
      const w=15-Math.abs(i);
      rect(p,kx-w,ky+i,2*w,1,ink);
      if (w>2) {
        rect(p,kx-w+2,ky+i,w-2,1,i>0?gold:'#ed5b47'); rect(p,kx,ky+i,w-2,1,i<0?milk:'#e83e61');
      }
    }
    // Leaves travel with the rising kite, including the longest tail.
    let a=kx,b=ky+13;
    for(let j=0;j<total;j++) {
      const n = j+1;
      const x=kx-6-n*19+Math.sin(t*4+n)*4,y=ky+10+n*(6+h*.14);
      for(let i=0;i<20;i++) rect(p,a+(x-a)*i/20,b+(y-b)*i/20,2,2,'#a93f48');
      item(x,y,1);
      a=x; b=y;
    }
  },
};

const curl = [
  '....fffffff...', '..ffdddddddff.', '.fdddfffffdddf', 'fddff.....ffdf', 'fdf...fff..fdf', 'fdf..fdddf.fdf',
  'fdf..fdff..fdf','fddf..fffffddf', '.fddffddddddf.', '..fff.ffffff..',
];
function imprint(p:Pen,x:number,y:number,scale:number) {
  p.save(); p.translate(Math.round(x),Math.round(y)); p.scale(scale,scale);
  sprite(p,-7,-5,curl,{f:'#ffd898',d:'#aa4a50'});
  p.restore();
}
export const fossil:Theme = {
  turf:['#ffdf81','#ff9052','#bd4a46','#532c4a'],
  hero:zig,
  sky(p,t,pan) {
    far(p,'fossil',t,pan);
    for (const [i,y] of [70,58,53,66,77,71,47,39,61,74].entries()) {
      const x=i*36-12-pan*.17;
      for(const j of [0,1,2,3,4]) {
        rect(p,x-j*2,y+j*14,40+j*4,18,'#a3445d');
        rect(p,x-j*2,y+j*14,23+j*4,18,j%2?'#de6860':'#ef865e');
        rect(p,x-j*2,y+j*14,39+j*4,3,j%2?'#f99c60':'#ffb36c');
        rect(p,x-j*2+19,y+j*14+5,4,7,'#a3475755');
      }
      if (i%3===1) imprint(p,x+8,y+11,1);
    }
    rect(p,0,100,256,44,'#79718f');
    for(let i=0;i<25;i++) rect(p,(i*27+t*7)%280-21,101+i**2%44,14,1,i%2?'#e78c82':'#ffbd8d');
    for (let i=0;i<3;i++) {
      const x=(289-i*61-t*11)%289-14,y=25+i*9+Math.cos(i*2+t*3)*3;
      rect(p,x,y,9,2,'#924765'); rect(p,x+4,y+2,2,2,'#924765');
      rect(p,x-2,y-Math.sin(t*6+i)*2,4,2,'#924765'); rect(p,x+7,y-Math.sin(t*6+i)*2,4,2,'#924765');
    }
    for(const x of [-10,205]) {
      rect(p,x,116,71,28,'#682e54'); rect(p,x+5,110,52,10,'#cf5457');
      rect(p,x+8,107,45,7,'#ffa462'); imprint(p,x+29,128,2);
    }
  },
  delivery(p,t,total,item) {
    rect(p,11,102,234,28,'#652d4b'); rect(p,15,96,226,29,'#da7055');
    rect(p,17,94,222,6,'#ffbe76');
    for(let i=0;i<total;i++) {
      const x=98+Math.round((i+.5)*134/total);
      const n=u(t-.2-i*.21), press=Math.sin(n*Math.PI);
      if(n>.48) imprint(p,x,111,1);
      item(x,70+Math.round(36*press),2);
      if(press>.91) for(const sign of [-1,1]) rect(p,x+sign*12,99,3,3,milk);
    }
    hero(p,zig,t,53,97+Math.sin(t*7)*2);
  },
};

const oak = [
  '......uuuuu.....','....uuullluu....','..uullgggllluu..','.uullggggggglu..','.uggggggllggluu.',
  'uuuggggggggggggu','uugggdggggglgggu','.gggddggggggggg.','..gdddbggdgddg..','......bbb.......','......bbb.......',
];
function tree(p:Pen,x:number,y:number,scale:number,autumn:boolean) {
  p.save(); p.translate(Math.round(x),Math.round(y)); p.scale(scale,scale);
  sprite(p,-8,-11,oak,autumn?{u:'#ffdf5c',l:'#ffb64f',g:'#e46342',d:'#a84341',b:'#703657'}
    :{u:'#cbeb5e',l:'#8ed14c',g:'#519b4c',d:'#307467',b:'#683b45'});
  p.restore();
}
export const acorn = [
  '......kkk.....', '.....kook.....', '..kkkkokkkkk..', '.koooooooookk.', 'koaoaoaoaoaoak',
  'kaaaaaaarkkkak', '.kkkkkkkkkkkk.', '.koyyoooorrrk.', '..kyoorrrrrk..', '..koooorrrrk..',
  '...koorrrrk...', '....krrrrk....','.....kkkk.....',
];
export function trainCap(p:Pen,x:number,y:number) {
  sprite(p,x-7,y-6,acorn,{k:ink,o:'#ed9b48',a:'#87504b',y:milk,r:'#ca5c32'});
}
export const rail:Theme = {
  turf:['#ffe371','#ef9945','#a9533c','#41294c'],
  hero:rusty,
  sky(p,t,pan) {
    far(p,'rail',t,pan);
    for(let i=0;i<12;i++) {
      const x=i*28-pan*.16;
      tree(p,x,90+i*5%9,3+i%3,i%2===1);
    }
    for(let i=0;i<7;i++){
      const x=i*51-pan*.33;
      rect(p,x,86,8,53,'#793f51'); rect(p,x+2,86,4,53,'#c67245');
      for(let j=0;j<5;j++) {
        rect(p,x+8+j*3,114-j*5,4,6,'#793f51'); rect(p,x-j*3-4,114-j*5,4,6,'#793f51');
      }
    }
    rect(p,0,81,256,10,'#a34f40'); rect(p,0,80,256,2,'#ffbd6c'); rect(p,0,88,256,3,'#682e50');
    for(let i=0;i<26;i++) rect(p,i*11-pan*.18,84,3,2,'#6d3d52');
    const caboose=25+t*15-pan*.18;
    for(let i=0;i<4;i++) {
      const x=caboose-i*24;
      rect(p,x,67,21,11,teal); rect(p,x,67,21,3,'#ffe39a'); rect(p,x+3,71,7,4,'#6adbe5');
      for(const j of [3,15]) rect(p,x+j,77,4,3,ink);
    }
    rect(p,caboose+11,60,6,8,ink); rect(p,caboose+9,59,10,2,ink);
    for(let i=0;i<4;i++) rect(p,caboose+9-i*8,45-i*7+Math.sin(t*4+i)*3,9+i*2,8+i*2,'#ffffffb8');
    tree(p,14-pan*.34,144,4,true); tree(p,253-pan*.34,147,4,true);
  },
  delivery(p,t,total,item) {
    rect(p,0,118,256,26,'#653749'); rect(p,0,116,256,3,gold);
    const x=72-(total-2)*7+14*(1-lift(t/2));
    hero(p,rusty,t,x,112);
    for(let j=0;j<total;j++) {
      const cx=x+40+j*31;
      rect(p,cx-20,107,34,4,ink);
      for(const sign of [-1,1]) {
        const wheel=cx+sign*7;
        rect(p,wheel-4,108,8,8,ink); rect(p,wheel-2,110,4,4,gold);
        rect(p,wheel+Math.sin(t*12)*2,112+Math.cos(t*12)*2,1,1,ink);
      }
      p.save(); p.translate(Math.round(cx),97); p.scale(2,2);
      trainCap(p,0,0);
      p.restore();
      item(cx,77+Math.sin(t*6+j)*2,2);
    }
  },
};

const pine = [
  '.....l.....','....lll....','...lllbm...','..llbbmmn..','...lbmmn...','..llbbmmn..',
  '.llbbbmmnn.','..lbbmmnn..','.llbbbmmnn.','lllbbbbmmnn','...mnnmn...','....mn.....',
];
export const star:Theme = {
  turf:['#acebea','#6995d3','#5953a4','#271e59'],
  hero:fern,
  sky(p,t,pan) {
    far(p,'star',t,pan);
    for (let j=0;j<75;j++) {
      const x=j*4-pan*.15;
      const y=85+Math.sin(j*.33)*8+Math.sin(j*.11)*12;
      rect(p,x,y,4,135-y,'#504a93'); rect(p,x,y,4,4,'#f4daec');
      rect(p,x,y+3,4,6,'#bdadd9');
    }
    for (let i=0;i<15;i++) {
      p.save(); p.translate(Math.round(i*23-10-pan*.29),143); p.scale(2+i%2,3+(i*3%5));
      sprite(p,-5,-12,pine,{l:'#539aa9',b:'#236483',m:'#2d3f7e',n:'#282756'});
      p.restore();
    }
    const x = 54-pan*.25;
    rect(p,x-14,73,29,41,'#91659a'); rect(p,x-11,75,16,34,'#cd99a9');
    for(let i=-16;i<=16;i+=2) {
      const h=Math.round(Math.sqrt(256-i*i));
      rect(p,x+i,73-h,2,h,i>4?'#3679a9':'#65c7cb');
    }
    rect(p,x-17,71,36,4,ink); rect(p,x-4,82,7,8,gold);
    for(let i=0;i<9;i++) rect(p,x+4+i*3,62-2*i,5,8,ink);
    rect(p,x+28,45,4,11,gold); rect(p,x+31,46,2,7,milk);
  },
  delivery(p,t,total,item) {
    rect(p,6,117,208,6,'#ac7590'); rect(p,11,123,197,6,'#5c365f');
    rect(p,22,125,15,20,ink);
    hero(p,fern,t,65,117);
    for(let i=0;i<total;i++) {
      const n=(i-(total-1)/2)/Math.max(1,total-1);
      const angle=n*(.42+1.66*lift(t*.69))+.15*Math.sin(t*6);
      const x=155+Math.sin(angle)*74, y=112-Math.cos(angle)*74;
      for(let j=0;j<37;j++) rect(p,155+(x-155)*j/37,112+(y-112)*j/37,3,3,gold);
      item(x,y,2);
    }
    rect(p,150,107,12,11,ink); rect(p,152,107,8,8,milk);
  },
};
