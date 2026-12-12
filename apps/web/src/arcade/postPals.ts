import { type Theme, rect, sprite } from './pixels';

// The four animals who saw the paper moon. Feet sit on row 19 in every
// pose. Ears, tails, wings and feet move on different beats.
type Hero = Theme['hero'];
const ink = '#241d42', paper = '#fff8d8', white = '#ffffff';
const coat = { k:ink, w:white, c:paper, y:'#ffdd53', s:'#ff847b', b:'#1462ac', h:'#55efe2',
  r:'#dd4936', f:'#ff8535', a:'#9c3c37', o:'#ffb64c', v:'#dca35a', d:'#764044' };
const freckle = { ...coat, d:'#116565', a:'#31ad69', f:'#71de5a', o:'#d0f65f' };
const wing = { ...coat, a:'#70425d', r:'#a85748', f:'#d77d43', o:'#ffc36e', h:'#acd9dd' };
const paws = [['.kk..','kffk.','kccck','.kkk.'],['..kk.','.kffk','kccck','.kkk.']];
const scarf = ['...kkk','kkkbhhk','khbbhhk','kbhkkk','.kk'];
const fox = [
  '.....kk......kk.', '.....krk....krk.', '.....kackkkkack.', '.....kffofffffk.', '....kfffoofffffk',
  '....kfoffoofoffk','....kfcffofffcfk','....kccfcffcccfkk','....kcccccwcccckk','.....kcccccwcck.',
  '.....kkhhbhhhk..','....krfkhhhbk...','...kraffkccck...','...kaafffkcwk...','...kakaaffck....','....kkakkkk.....',
];
const brush = [
  '..kkk...', '.kccck..','kccwck..','kcoffk..','kfoffk..','kfffrk..','.kfrrkk.','.kfrarkk','..kraaak','...kkkk.',
];
export const flick: Hero = (p,x,y,pose,f) => {
  const leap = pose === 'jump', up = pose === 'cheer', stride = pose === 'run' && f%4<2;
  sprite(p,x,y+5+(stride?2:up?-3:f%10<5?0:1),brush,coat);
  const top = y+1+(stride?1:0);
  sprite(p,x+2,top,fox,coat);
  for (const i of [10,15]) {
    rect(p,x+i,top+5,2,3,ink);
    if (up || f%30===18) rect(p,x+i,top+6,2,2,paper);
    else rect(p,x+i,top+5,1,1,white);
  }
  rect(p,x+14,top+8,2,1,ink);
  sprite(p,x+3,top+9,scarf,coat);
  sprite(p,x+(stride?4:6),y+(leap?13:16),paws[1],coat);
  sprite(p,x+(stride?14:11),y+(leap?12:16),paws[0],coat);
  if (up) sprite(p,x+14,y+(f%6<3?8:10),paws[0],coat);
};

const lizard = [
  '.......kkk..kkk.', '......kofakkofak','.....koffffofafk','.....kfffffffafk',
  '.....kfoffffffakk','.....kfofffffffak','......kooooooffok','.......kccccccck',
  '......kryrrrkkk.','.....kffkkyyk...','....kofaffcck...','...kofafffock...',
  '..kfafffaffck...','kkffafaffffak...','kaaaakkkkakk....','.kkk............',
];
export const zig: Hero = (p,x,y,pose,f) => {
  const leap = pose === 'jump', up = pose === 'cheer', run = pose === 'run';
  const top = y+1+(run?f%2:f%14>8?1:0);
  sprite(p,x,y+(leap?10:up?5:7)+(f%8<4?0:1),
    ['.kkk..','kaofk.','kfkkk.','kffkk.','.kfokk','.kffak','..kaak','...kkk'],freckle);
  sprite(p,x+3,top,lizard,freckle);
  for (const i of [10,15]) {
    rect(p,x+i,top+1,3,4,paper);
    rect(p,x+i+1,top+1,2,up || f%28===23 ? 1 : 3,ink);
    rect(p,x+i+1,top+1,1,1,white);
  }
  rect(p,x+11,top+5,2,1,coat.s); rect(p,x+14,top+6,4,1,ink);
  sprite(p,x+(run && f%4<2?4:7),y+(leap?13:16),paws[1],freckle);
  sprite(p,x+(run && f%4<2?14:11),y+(leap?12:16),paws[0],freckle);
  sprite(p,x+12,top+(up?(f%6<3?5:7):leap?8:10),['...k.','kkkfk','kffok','.kkk.'],freckle);
};

const curl = [
  '...kkkk...', '..kofffk..','.koffoffk.','koorkafok.','kofk.kfak.','kffk.kak..','kffrkkk...',
  'koffraaak.','.koffrrrak','.kfofrraak','..kffraakk','...kaakk..','....kk....',
];
const squirrel = [
  '....kk..kk..','...kofkkafk.','...kfcfkoak.','..kffooffffk','..kofoffoffk',
  '..kofffffffk','..kfoofcffck','..koccccccckk','...kccwcccckk','...kbbbbbbk.',
  '..krfrhhhk..','.krffrkcwk..','krrffkccwk..','karrfccwck..','.kaaarcck...','..kkkkkk....',
];
export const rusty: Hero = (p,x,y,pose,f) => {
  const leap = pose === 'jump', up = pose === 'cheer', stride = pose === 'run' && f%4<2;
  sprite(p,x,y+(stride?5:leap?0:f%9<4?2:3),curl,coat);
  const top = y+1+(stride?1:0);
  sprite(p,x+7,top,squirrel,coat);
  rect(p,x+14,top+4,3,3,ink);
  rect(p,x+14,top+4,1,1,white);
  if (up || f%30===17) rect(p,x+14,top+5,3,2,paper);
  rect(p,x+11,top+6,2,1,coat.s);
  sprite(p,x+(stride?6:8),y+(leap?13:16),paws[1],coat);
  sprite(p,x+(stride?14:12),y+(leap?13:16),paws[0],coat);
  sprite(p,x+13,top+(up?(f%6<3?6:8):leap?8:10),paws[0],coat);
};

const owl = [
  '....kkkkkkkk..','..kkfoooooffkk','.kfoocooocoofk','koccccocccccofk','kccccccccccccok',
  'kccwwccccwwccck','kccwwccccwwccck','kcccckykcccccck','.kccckokcccccak','..kccckcccccak.',
  '...koccccccak..','..kafffffffak..','..kroccvcccrk..','..krocvccvcrk..','...krhccccrk...',
  '....krhhhrk....','.....kkkkk.....',
];
const feathers = ['...kkk','..kofk','.kooak','koffk.','kfak..','kkk...'];
export const fern: Hero = (p,x,y,pose,f) => {
  const flying = pose==='jump' || pose==='cheer', flap = flying ? f%6<3 : pose==='run' && f%4<2;
  const top = y+(flap?0:1);
  for (const i of [6,12]) sprite(p,x+i-(flap && i===6?2:0),y+(flying?15:17),['.kkk.','kyyok','.kkk.'],coat);
  sprite(p,x+3,top,owl,wing);
  for (const i of [6,12]) {
    rect(p,x+i,top+4,4,3,ink);
    if (flying || f%31===11) rect(p,x+i,top+5,4,2,paper);
    else rect(p,x+i+1,top+4,1,1,white);
    rect(p,x+i,top+7,2,1,coat.s);
  }
  for (const sign of [-1,1]) {
    p.save();
    p.translate(x+(sign===1?0:20),top+(flap?9:11));
    p.scale(sign,flap?-1:1);
    sprite(p,0,0,feathers,wing);
    p.restore();
  }
};
