import { rect, sprite, type Pen } from '../../arcade/pixels';
import { cream, ease, fern, gold, ink, line, plaque, pool, shine, water } from './land';
import type { Edition, Writer } from './letters';
import { token } from './tokens';

// These are visits after landing. They never add a pad, change the song
// or assume that Dot has found a drum, a light or a box for Pip.
export const seaFinds = {
  whalesong:[
    {id:'flick',e:0,action:'Call the fish',line:'The fish leaps through Pip’s spray!'},
    {id:'rusty',e:0,action:'Sail the boat',line:'Pip gives the boat a gentle nudge.'},
    {id:'fern',e:1,action:'Lift the crown',line:'Pip lifts a crown on a spout of mist!'},
  ],
  reeds:[
    {id:'zig',e:1,action:'Call the beetle',line:'A beetle climbs a reed. Dot waves!'},
    {id:'rusty',e:1,action:'Dance with the worm',line:'Dot hops. The worm wiggles to the beat!'},
  ],
  cave:[
    {id:'zig',e:0,action:'Sing to the shell',line:'Dot sings. The shell sings back!'},
    {id:'flick',e:1,action:'Call the ray',line:'A spotted ray swims through a ring of bubbles!'},
    {id:'fern',e:0,action:'Light the cave',line:'A heart glows in the cave. Its twin shines in the pond!'},
  ],
} as const satisfies Record<string,{id:Writer;e:Edition;action:string;line:string}[]>;

const colors={ k:ink, w:cream, y:gold, c:pool, p:'#ff8b8d', o:'#ff7132',
  b:'#146abe', d:'#1d4493', a:'#32b8ed', l:'#dff894', g:fern, f:'#259359' };
const arc=(n:number)=>Math.sin(Math.PI*ease(n));
function tile(p:Pen,x:number,y:number,scale:number,rows:string[]) {
  p.save(); p.translate(Math.round(x),Math.round(y)); p.scale(scale,scale);
  sprite(p,0,0,rows,colors);
  p.restore();
}

function backdrop(p:Pen,shore:string,t:number,contrast:boolean) {
  const day=shore==='reeds', night=shore==='whalesong';
  const bands=day?['#2298bb','#47cfc9','#84e5ba','#f5ebab']
    :night?['#222155','#342c79','#4c4794','#287c99']:['#1a1a46','#2b2b68','#33528b','#468caa'];
  bands.forEach((c,i)=>rect(p,0,24*i,256,24,c));
  for(let i=0;i<96;i++) rect(p,i*41%256,22+24*(i%3),2+i%4,3,bands[i%3+1]);
  if(night) {
    for(let i=0;i<40;i++) rect(p,i*71%253,4+i*13%65,2,2,i%3?'#887acd':cream);
    for(let i=0;i<32;i++) {
      const h=Math.floor(63+10*Math.sin(i*.26+t*.3));
      rect(p,i*8,h,8,96-h,'#275580');
    }
    // Whale arch stays in the distance. No lamps from a future flight.
    for(let i=0;i<=20;i++) {
      const a=i*Math.PI/20, x=215+36*Math.cos(a),y=92-51*Math.sin(a);
      plaque(p,x-10,y-8,20,18,'#202454');rect(p,x-9,y-8,16,4,'#387ca1');
    }
  } else for(let i=0;i<32;i++) {
    if(day) {
      const leaf=14+8*Math.cos(i*.3)+Math.floor(5*Math.sin(i*1.86));
      rect(p,i*8,0,8,leaf+3,'#387c68');rect(p,i*8,0,8,leaf,'#57a952');
      const h=12+8*Math.sin(i*.34);
      rect(p,i*8,96-h,8,h+1,'#318c72');rect(p,i*8,96-h,8,4,'#7dc752');
    } else {
      const h=12+6*Math.sin(i*.4)+Math.max(0,66-Math.min(i,31-i)*10);
      rect(p,i*8,0,8,h,'#513f81');rect(p,i*8,h-5,8,5,'#7760a9');
      if(i%3===1) rect(p,i*8,0,8,h-6,'#342968');
      const rock=10+4*Math.cos(i*.4)+Math.max(0,30-Math.min(i,31-i)*5);
      rect(p,8*i,96-rock,8,rock+1,'#28306b');
      rect(p,8*i,96-rock,8,3,'#6656a0');
    }
  }
  water(p,day?'flick':'fern',t,96);
  if(contrast) rect(p,0,0,256,144,'#050d30a6');
}

// Pip keeps the pale ribs, bright tail tips and spots from the night flight.
function pip(p:Pen,x:number,y:number,t:number) {
  const beat=Math.sin(t*5);
  line(p,x-28,y-15,x-56,y-32+beat*5,16,ink);
  line(p,x-28,y-15,x-56,y-32+beat*5,10,'#146abe');
  tile(p,x-81,y-56+beat*5,3,[
    '.kkk.........kkk.','.kyckk.....kkcyk.','.kcabkk...kkback.',
    '..kaabbkkkbbaak..','...kbbbaaabbbk...','....kkbbabbkk....',
    '......kkbkk......','.......kkk.......',
  ]);
  tile(p,x-45,y-54,3,[
    '..............kkkkkkkkkkkk....','..........kkkkcaaaaayaaaackk..',
    '........kkbaaaawbaaabbbbbbcck.','......kkbaabbabbbabbbbbbbbbbk.',
    '....kkbabbwbbbbbbbbbbybbabbbbk','..kkbbbbbbbbbbybbbbbbbbbbbbbbk',
    '.kbbbbbbbbbabbbbbbbbbbbbbbbbbk','kbbbabbdbbbbbbbbbbbbbbbbbbbkkk',
    'kbbbdbddddbbbbbbbbbbbbbbkkkppk','kdbdddddddddbbbbbbbbkkkkpppppk',
    'kdddddadddddbbbbbbbkwywwwwwwk.','.kdddddddddbbbbbywwwwwwywwkk..',
    '..kbbbddddddwwwwwwwwywwwwkk...','...kkbbbbwwwwwywwwwwywwwk.....',
    '.....kkkwwywwwwywwwwykkk......','........kkkkwwwwwwkkk.........',
    '............kkkkkk............',
  ]);
  const blink=t>1.3&&t<1.48;
  plaque(p,x+9,y-40,12,blink?4:14);
  if(!blink){rect(p,x+12,y-38,5,5,cream);rect(p,x+17,y-31,2,2,gold);}
  rect(p,x+9,y-25,8,3,'#ff939e');
  tile(p,x-24,y-21+beat*3,3,[
    '..kkkkk....','.kaaaabk...','kabbabbbk..','kbbbbbbabk.',
    '.kbbabbbbk.','..kkbbbback','....kkccyyk','......kkkk.',
  ]);
  shine(p,x-72,y-51+beat*5,3);shine(p,x+1,y-3+beat*3,3);
}

type Guest=(x:number,y:number)=>void;
function bay(p:Pen,t:number,id:Writer,put:Guest) {
  const go=ease((t-.35)/2.3),bob=3*Math.sin(t*3);
  const boat=id==='rusty', crown=id==='fern';
  const x=boat?92+34*go:crown?124:87;
  const y=107+bob+(crown?18*go:0);
  if(!boat) {
    const top=y-52;
    for(const side of [-1,1]) for(let i=0;i<33;i++) {
      const u=i/32;
      const dx=(crown?9:side===1?83:44)*u*go;
      const v=crown?u*37:Math.sin(u*2.7)*40;
      rect(p,x+side*dx,top-v*go,5,5,'#52d5ed');
      rect(p,x+side*dx,top-v*go,3,3,cream);
    }
    for(let i=0;i<14;i++) {
      const u=(t*.9+i*.071)%1;
      rect(p,x+2+(i%2?1:-1)*u*go*(crown?39:63),top-go*(12+31*Math.sin(Math.PI*u)),3,4,pool);
    }
    if(crown) put(x+2,top-10-34*go);
    else {
      const a=ease((t-1)/2.2);
      p.save();p.translate(Math.round(208-55*a),Math.round(105-73*a-16*Math.sin(a*Math.PI)));p.scale(-1,1);
      put(0,0);p.restore();
    }
  }
  for(let i=0;i<7;i++) rect(p,x-68+i*18,y+i%3*4,13,2,pool);
  pip(p,x,y,t);
  if(boat) {
    const hull=Math.max(174,x+67);
    put(hull,86+bob);
    for(let i=0;i<4;i++) rect(p,hull-21+10*i,109+bob+i%2*3,8,2,cream);
  }
}

function dot(p:Pen,y:number,t:number,wave:boolean,sing:boolean) {
  // The orange scarf distinguishes Dot from the band.
  tile(p,26,y-40+2*Math.sin(t*7),3,[
    'kkkkkkkkkk.','.kooyooook.','..kooyoook.','.kooyooook.','kkkkkkkkkk.',
  ]);
  tile(p,31,y-31,3,[
    '.......kkkkkkkkkk.......','...kkkkgggwwwwgggkkkk...',
    '..kglggkgwwwwwwgkgglgk..','.kgggggkgwwwwwwgkgggggk.',
    '.kggffkkgwwwwwwgkkffggk.','.kffkk.kgwwwwwwgk.kkffk.',
    '..kk...kfwwwwwwfk...kk..','...kkk.kffwwwwffk.kkk...',
    '.kkggykkgkkwwkkgkkyggkk.','.kkkkkykykkkkkkykykkkkk.',
  ]);
  tile(p,41,y-36,3,['kkkkkkkkkkkkkkkk','kooooooooyoooook','.kkyyyyyyyyoook.','...kkkkkkkkkk...']);
  tile(p,32,y-78,3,[
    '....kkkkk......kkkkk....','...kllgggk....kgggllk...',
    '..klgyyyyykkkkyyyyyglk..','..kgyyyyyyggggyyyyyygk..',
    '..kgyyyyyygllgyyyyyygk..','..kgyyyyyyggggyyyyyygk..',
    '..kgggyyyggggggyyygggk..','.kggggggggkggkggggggggk.',
    'kggggggggggggggggggggggk','kgggwwwwwwwwwwwwwwwwgggk',
    'kgppwwwkkkkkkkkkkwwwppgk','.kppwwwwkppppppkwwwwppk.',
    '..kkwwwwwkkkkkkwwwwwkk..','....kkkwwwwwwwwwwkkk....',
    '.......kkkkkkkkkk.......',
  ]);
  for(const x of [46,78]) {
    const closed=t>1.5&&t<1.68;
    plaque(p,x,y-71,13,closed?4:12);
    if(!closed){rect(p,x+6,y-70,5,5,cream);rect(p,x+2,y-64,2,2,pool);}
  }
  if(sing) {
    plaque(p,61,y-49,15,13);rect(p,64,y-42,9,4,'#ff7993');
  }
  if(wave) {
    const palm=y-34+5*Math.sin(t*10);
    line(p,89,y-14,109,palm,11,ink);line(p,89,y-14,109,palm,6,fern);
    for(const d of [-1,0,1]) {
      plaque(p,105+d*7,palm-7+4*Math.abs(d),8,8);
      rect(p,107+d*7,palm-5+4*Math.abs(d),4,4,gold);
    }
  }
}

function note(p:Pen,x:number,y:number,c:string) {
  tile(p,x,y,2,['...kkkkk','...kyyyk','...kykkk','...kyk..','...kyk..','.kkkyk..','kyyyyk..','kyyyk...','.kkk....']);
  rect(p,x+3,y+12,5,4,c);rect(p,x+8,y+2,6,2,c);
}
function pond(p:Pen,t:number,shore:string,id:Writer,put:Guest) {
  const reed=shore==='reeds', dance=reed && id==='rusty', echo=!reed && id==='zig';
  const a=ease((t-.4)/2.7),beat=Math.sin(t*5);
  if(reed) {
    for(const [x,h] of [[8,56],[27,42],[211,39],[238,57],[250,36]]) {
      line(p,x,116,x+beat*3,116-h,4,'#234137');
      plaque(p,x-4+beat*3,93-h,9,25,'#69344a');rect(p,x-2+beat*3,96-h,4,12,'#e08a47');
    }
  }
  for(const x of dance?[66,179]:[66]) {
    plaque(p,x-49,108,99,16);plaque(p,x-45,109,92,10,'#48be69');
    rect(p,x-31,111,62,3,'#bcf46c');
  }
  dot(p,109-(dance?Math.abs(Math.sin(t*3.5))*21:3*beat),t,reed&&a>.2,echo);
  if(dance) {
    put(175+beat*13,87+3*beat);
    note(p,131,36+beat*6,gold);note(p,194,27-beat*7,pool);
  } else if(reed) {
    const x=169+6*beat;
    line(p,180,115,x,28,9,ink);line(p,180,115,x,28,5,'#6ece64');
    plaque(p,x-9,10,19,39);plaque(p,x-6,13,13,33,'#a54e42');rect(p,x-4,18,3,19,gold);
    put(182+(x-16-182)*a,99-59*a);
  } else if(echo) {
    plaque(p,150,95,88,25,ink);plaque(p,154,97,80,19,'#71619a');
    rect(p,163,98,64,5,'#b2abdd');
    put(191,75-6*arc((t-1.1)/1.65));
    note(p,107+21*a,42-18*a,gold);
    if(t>.9) note(p,182-25*a,31+4*beat,pool);
  } else if(id==='flick') {
    const x=194-16*a;
    for(let i=0;i<12*a;i++) {
      const angle=i*Math.PI/6+t*.4;
      tile(p,x+50*Math.cos(angle)-5,67+48*Math.sin(angle),2,['.www.','wc..w','c...c','c...c','.ccc.']);
    }
    put(x,108-36*a+beat*3);
  } else {
    const x=178,y=61-12*a;
    for(const s of [-1,1]) shine(p,x+s*34,y+s*beat*11,4);
    put(x,y);
    p.save();p.translate(x,Math.round(116+4*a));p.scale(1,-1);put(0,0);p.restore();
    for(let i=0;i<4;i++) rect(p,x-24+6*Math.sin(t*5+i),96+12*i,47,2,i%2?'#25255a':'#6569b6');
  }
}

export function drawSeaGuest(p:Pen,shore:string,id:Writer,e:Edition,t:number,contrast:boolean) {
  backdrop(p,shore,t,contrast);
  const put:Guest=(x,y)=>token(p,id,e,x,y,3,t);
  if(shore==='whalesong') bay(p,t,id,put);
  else pond(p,t,shore,id,put);
}
