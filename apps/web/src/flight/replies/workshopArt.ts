import { themes } from '../../arcade/draw';
import { rect, sprite, type Pen } from '../../arcade/pixels';
import { animal, coral, cream, ease, fern, gold, ink, line, plaque, pool, water } from './land';
import type { Edition, Writer } from './letters';
import { token } from './tokens';

// The stamp joins the last beat of the opened Story workshop. The little
// raft, ramp, bench, reel, shelf and frame use the boards in its plan.
export const workshopFinds: Record<string,{id:Writer;e:Edition;line:string}> = {
  reef:    {id:'flick',e:1,line:'A spotted ray follows the shrimp home.'},
  rail:    {id:'rusty',e:0,line:'The cat spots a boat on the letter.'},
  star:    {id:'fern',e:1,line:'A crown settles over the dome.'},
  cape:    {id:'flick',e:0,line:'A fish leaps up to the gull kite!'},
  nursery: {id:'rusty',e:1,line:'A worm waves from the bigger pot.'},
  fossil:  {id:'zig',e:0,line:'Two curls! One in stone. One on Zig’s shell.'},
};

type Picture = (p:Pen,t:number,stamp:(x:number,y:number,size?:number)=>void)=>void;
const colors={k:ink,w:cream,y:gold,f:coral,c:pool,g:fern,r:'#a83949',o:'#ff8f36',p:'#ffacc5',b:'#a95a39'};
function tile(p:Pen,x:number,y:number,size:number,rows:string[]) {
  p.save();p.translate(Math.round(x),Math.round(y));p.scale(size,size);
  sprite(p,0,0,rows,colors);p.restore();
}
function board(p:Pen,x:number,y:number,u:number,v:number) {
  line(p,x,y,u,v,12,ink);
  line(p,x,y,u,v,8,'#d97944');
  line(p,x,y-1,u,v-1,4,'#ffc472');
  rect(p,x-1,y-1,3,3,'#643755');
}

const reef:Picture=(p,t,stamp)=>{
  water(p,'flick',t,78);
  // The raft has just come back through the arch.
  for(let i=0;i<=18;i++) {
    const a=i*Math.PI/18;
    const x=49+44*Math.cos(a),y=79-46*Math.sin(a);
    plaque(p,x-10,y-10,21,21,'#413e6d');
    plaque(p,x-8,y-8,17,13,i%2?'#8980aa':'#a897b5');
  }
  const x=81+99*ease(t/3), y=74+2*Math.sin(t*4);
  for(const dy of [0,12]) board(p,x-52,y+dy,x+52,y+dy);
  for(const s of [-1,1]) {
    rect(p,x+46*s-4,y-6,8,24,ink);
    rect(p,x+46*s-2,y-5,4,22,cream);
  }
  tile(p,x-40,y-31,2,[
    '....kkkkkk....','..kkppwwppkk..','.kpppfppfpppk.','kpwwpfppfpwppk',
    'kppfpfppfpfppk','kppfpfppfpfppk','.kppffppffppk.','..kfpfppfpfk..',
    '...kfppppfk...','....kppppk....','...kfppppfk...','...kkkkkkkk...',
  ]);
  const j=y-31-5*Math.max(0,Math.sin(t*5))*ease(4-t);
  for(const n of [0,7]) line(p,x+28,j+5,x+35+n,j-12+n,2,ink);
  tile(p,x-6,j,2,[
    '......kkkkkkkkk.....','....kkppwppppppkk...','...kpppfppppkwkppk..',
    '..kppfppfpppkkkpppk.','.kpfppfppfppppppffkk','.kfpfppffffffffffkk.',
    '.kppffkkkkkkkkkkk...','.kffkk...k.k.k......','..kpfk...k.k.k......',
    'kkkppk..k.k.k.......','kppfpk..k.k.k.......','.kkkkk..k.k.k.......',
  ]);
  const rx=35+75*ease((t-.6)/3);
  for(let i=0;i<5;i++) {
    const z=(i*.2+t*.6)%1;
    tile(p,rx-29+7*Math.sin(8*z),128-31*z,1,['.ww.','w..w','c..c','.cc.']);
  }
  stamp(rx,115+2*Math.sin(t*4));
};

const rail:Picture=(p,t,stamp)=>{
  rect(p,0,127,256,17,'#593356');rect(p,0,127,256,4,'#f99856');
  for(const n of [0,1]) for(const dy of [0,13]) {
    const x=104+n*68, y=105-n*17+dy;
    board(p,x,y,x+55,y-14);
  }
  // A letter slips from the green bag. The paw reaches out to stop it.
  tile(p,184,35,3,[
    '.....kkkkk.....','.....kgggk.....','.....kyyyk.....','....kgggggk....',
    '...kgwgggggk...','..kgwgggggggk..','..kgggggggggk..','.kkkkkkkkkkkkk.',
    '.kofffffffffok.','..kkkkkkkkkkk..','...kyk...kyk...','...kkk...kkk...',
  ]);
  const a=ease((t-.2)/2), x=163-89*a, y=47+55*a-24*Math.sin(a*Math.PI);
  plaque(p,x-34,y-25,68,50);plaque(p,x-31,y-22,62,44,cream);
  line(p,x-29,y-18,x,y+4,2,'#e9a257');line(p,x+29,y-18,x,y+4,2,'#e9a257');
  stamp(x,y,2);
  tile(p,4,47,4,[
    '.k.........k..','.kok.....kok..','.kooykkkyook..','.koyoyyyoyok..',
    'koyyoyyyoyyyk.','kyyyyyyyyyyyk.','kyyykwwwwkyyk.','kyyykwwwwkyyk.',
    'koywwwwpwwwyk.','.kywwwwkwwwk..','..kkwwwwwwk...','..koyywwyyk...',
    '.koyoywwwyyk..','.koyyywwwoyk..','.koyoywwwyyk..','.kooyywwwyyk..',
    '..koywwwwyyk..','..kywwkwywyk..','..kkkkkkkkkk..',
  ]);
  for(const s of [-1,1]) for(const n of [-1,1]) line(p,31+s*14,82+n,31+s*29,82+n*4,1,ink);
  const reach=ease((t-1.2)/.95);
  tile(p,28+14*reach,109-7*reach,3,['.kkkkk.','kyyywwk','kyywwwk','.kkwwkk','...kk..']);
};

const star:Picture=(p,t,stamp)=>{
  // Keep this patch of sky clear. Only the three stars of the bent
  // spoon and the fourth peeking out from behind the dome belong here.
  for(let i=0;i<32;i++) {
    const h=8+Math.round(Math.cos(i*.6)*5);
    rect(p,i*8,88-h,8,10+h,'#614f99');
    rect(p,i*8,87-h,8,3,'#9664ae');
  }
  rect(p,0,96,256,48,'#305681');rect(p,0,99,256,4,'#59a6a6');
  for(let i=0;i<29;i++) rect(p,i*31%250,106+i*19%37,4,2,'#5189aa');
  board(p,32,115,32,131);board(p,113,115,113,131);board(p,21,103,124,103);
  for(const [i,[x,y]] of [[23,24],[65,36],[92,64],[188-53*ease(t/2),79-42*ease(t/2)]].entries()) {
    tile(p,x-9,y-9,2,[
      '....k....','...kyk...','...kyk...','kkkywykkk','kyywwwyyk',
      '.kyywyyk.','..kyyyk..','.kyykyyk.','.kk...kk.',
    ]);
    rect(p,x-2,y-1,5,2,Math.sin(t*5+i)>0?cream:gold);
  }
  rect(p,158,88,80,46,ink);rect(p,161,93,74,38,'#e08878');
  for(let i=-41;i<=41;i++) {
    const h=Math.round(Math.sqrt(41**2-i*i));
    rect(p,198+i,91-h,1,h,ink);
    if(h>10) rect(p,198+i,94-h,1,h-6,i<0?'#7edbdc':'#418bc3');
  }
  for(const s of [-1,1]) line(p,198+9*s,56,198+12*s,87,3,'#1d6390');
  plaque(p,152,88,92,9);rect(p,154,90,88,4,cream);
  for(const x of [170,193,216]) {plaque(p,x,105,11,17);rect(p,x+2,107,7,12,gold);}
  stamp(198,25+9*ease((t-1.1)/1.5));
};

const cape:Picture=(p,t,stamp)=>{
  water(p,'flick',t,112);
  const x=106+33*ease(t/2.4),y=53-27*ease(t/2.4)+3*Math.sin(4*t);
  line(p,40,98,x,y,4,ink);line(p,40,98,x,y,2,coral);
  for(const s of [-1,1]) board(p,43-29*s,79,43+29*s,117);
  for(let i=-2;i<=2;i++) line(p,25+4*i,96+3*i,51+4*i,79+3*i,3,i%2?coral:'#b42948');
  // The paper gull has a red line. The fish jumps free of the water.
  tile(p,x-42,y-18,3,[
    'kkkk.................kkkk....','kwwwkk.............kkwwwk....',
    '.kwwwwkk.........kkwwwwk.....','..kwwwwwkk.....kkwwwwwk......',
    '...kwwwwwwkk.kkwwwwwkk.......','....kkwwwwwkkwwwwwkk.........',
    '......kkwwwwwwwwwkkk.........','........kwwwwwwwwwwk.........',
    '.......kkwwwwwwwwwkwk........','......kwwwwwwwwwwwwwkyyk.....',
    '......kkkkkwwwwwwwwkyyyyk....','..........kkkkkkkkkkkkkk.....',
  ]);
  const a=ease((t-.8)/2.4),fx=209-21*a;
  for(let i=0;i<9;i++) {
    const z=(t*.8+i*.11)%1;
    rect(p,fx+(i-4)*7,116-(13+i%3*4)*Math.sin(z*Math.PI),3,5,cream);
  }
  p.save();p.translate(Math.round(fx),Math.round(119-52*a-18*Math.sin(Math.PI*a)));p.scale(-1,1);
  stamp(0,0);p.restore();
};

const nursery:Picture=(p,t,stamp)=>{
  board(p,42,111,42,133);board(p,213,111,213,133);board(p,22,99,233,99);
  const lifted=ease(t/1.4), y=68-31*lifted;
  line(p,66,y,66,y-12,4,ink);
  tile(p,42,y-22,2,['.........kkk','kkk....kkggk','kggkk.kgggk.','.kgggkkggk..','..kkggkkk...','....kkk.....']);
  for(let i=0;i<22*lifted;i++) {
    const x=66+5*Math.sin(i*.28);
    rect(p,x-2,y+18+i,6,4,ink);rect(p,x,y+18+i,2,4,cream);
  }
  tile(p,44,y,3,['kkkkkkkkkkkkkk','kooooooooooook','kkkkkkkkkkkkkk','.kobbbbbbbbrk.','.kobbbbbbbbrk.','..kobbbbbbrk..','..kbbbbbbbbk..','..kkkkkkkkkk..']);
  const up=ease((t-1)/1.6);
  stamp(167+4*Math.sin(t*7),71-41*up);
  tile(p,122,48,4,[
    '.kkkkkkkkkkkkkkkkkkk.','koyyyyyyyyyyyyyyyyyok','koooooooooooooooooook',
    'kkkkkkkkkkkkkkkkkkkkk','.koffffffffffffffrrk.','.koffffffffffffffrrk.',
    '..kofffffffffffrrrk..','..kofffffffffffrrrk..','...kofffffffffrrrk...',
    '...kofffffffffrrrk...','....krrrrrrrrrrrk....','....kkkkkkkkkkkkk....',
  ]);
};

const fossil:Picture=(p,t,stamp)=>{
  plaque(p,13,21,110,101);plaque(p,20,26,94,88,'#804155');
  board(p,18,25,115,25);board(p,18,116,115,116);
  board(p,18,37,18,104);board(p,115,37,115,104);
  for(const size of [10,6]) for(let i=0;i<250;i++) {
    const a=i*.06,r=37-i*.135;
    const x=65+Math.cos(a)*r,y=74+Math.sin(a)*r;
    rect(p,x-size/2,y-size/2,size,size,size===10?'#d88454':i<250*ease(t/2.5)?cream:gold);
  }
  const up=ease((t-.5)/2.4);
  animal(p,'zig',188,136,t,3,up>.5?'cheer':'idle');
  stamp(188,65-19*up);
};

const scenes: Record<string,Picture> = { reef, rail, star, cape, nursery, fossil };
export function drawWorkshop(p:Pen,port:string,t:number,contrast:boolean):void {
  const {id,e}=workshopFinds[port];
  if(port==='star') {
    for(const [i,c] of ['#242056','#2f2b68','#41367b','#554489'].entries()) rect(p,0,i*24,256,24,c);
  } else if(port==='fossil') {
    // The bay outside has other shell fossils. In the cave there are two curls.
    rect(p,0,0,256,144,'#613457');
    for(let i=0;i<15;i++) {
      const x=i*18, y=115+Math.floor(8*Math.sin(i*.8));
      rect(p,x,y,18,144-y,'#963f52');rect(p,x,y,18,5,'#e06e51');
      rect(p,x,0,18,13+(i*19)%30,'#412543');
    }
    for(let i=0;i<144;i++) rect(p,122+Math.floor(i/2),i,36+i/9,1,'#ffd5903c');
    rect(p,0,136,256,8,'#f4935a');
  } else themes[port==='nursery'?'australia':port].sky(p,t,0);
  if(contrast) rect(p,0,0,256,144,'#09112da6');
  scenes[port](p,t,(x,y,size=3)=>token(p,id,e,x,y,size,t));
}
