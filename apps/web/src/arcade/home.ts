import { rect, sprite, type Theme } from './pixels';

const coast = {
  b: '#486e94', s: '#699db1', m: '#82b8b0', g: '#9ac77c', l: '#cedf8c',
  r: '#d86e61', p: '#ff9676', y: '#ffcb79', w: '#fff1c7', h: '#c3e6df',
};
const cloud = [
  '..........wwwwww........',
  '........wwwwwwwwww......',
  '...wwwwwwwwwwwwwwwhh....',
  '..wwwwwwwwwwhhwwwwhhhww.',
  'wwwwhhhhwwwhhhhhhhhhhhhh',
  '....hhhhhhhhhhhhhh......',
];
const fir = ['...g','..ggm','..gmm','.ggmm','.gmmb','gggmmb','mgmmmbb','...b'];
const hut = [
  '.........wh','.....ppppph','....pwyrrrrr','...pwywyrprrr','..pwyyyyyrrrrr',
  '.pwybyyywybbbbp','..wybybyyhhhhh','..wyyybyyhbhyh','..byyybyyhbhyh',
];
const beacon = [
  '........b........',
  '.......prr.......',
  '.....prrrrbb.....',
  '....prrrrrrbb....',
  '...bbbbbbbbbbb...',
  '....bwwwwwyyb....',
  '....bwywwyyyb....',
  '..b.bwwwwwyyb.b..',
  '..bbbbbbbbbbbbb..',
  '...bprrrrrrbb....',
  '....bwwwwwhsb....',
  '....bwwwwbhsb....',
  '....bwwwwbhsb....',
  '....bwwwwwhsb....',
  '...bppprrrrbrb...',
  '...bppprrrrbrb...',
  '...bppprrrrbrb...',
  '...bppprrrrbrb...',
  '...bwwwwwwwhsb...',
  '...bwwwwwwbhsb...',
  '..bwwwwwwwbhssb..',
  '..bwwwwwwwwhssb..',
  '..bppprrrrrrbrb..',
  '..bppprrbbbrbrb..',
  '..bppprrbybrbrb..',
  '.bppprrrbybrrbrb.',
  '.bppprrrbybrrbrb.',
  'bbbbbbbbbbbbbbbbb',
];
const observatory = [
  '...........y..........',
  '...........b........yy',
  '........bbbbb.....yyyr',
  '......bmmshhbb..yyyr..',
  '.....bmmsmshbbyyyr....',
  '....bmmsmmshbyyrbb....',
  '....bmsmmmshbbbbb.....',
  '...bmmshhmsbbbbbbbb...',
  '..bwwwwwwwwwwwwwwhhb..',
  '...bwywwwwwwwwwhhsb...',
  '...bwbbwyybyybbhhsb...',
  '...bwybwybbbyybhhsb...',
  '...bwybwybmbyybhhsb..',
  '...bwwwyybmbyywhhsb..',
  '..bwwwwwwbmbwwwwhhhb..',
];
const fur = {
  k: '#312039', d: '#6c3631', b: '#9d5035', a: '#d77a40', h: '#ffc168',
  c: '#fff2b6', w: '#ffffff', o: '#ff876b', t: '#f45c71',
};

export const home: Theme = {
  turf: ['#ddfc87', '#60c16a', '#b5664a', '#542f4d'],
  sky(p, t, pan) {
    const far = Math.round(pan * .08), near = Math.round(pan * .22);
    const bands = ['#6099df','#74b5e9','#8acfee','#addfe8','#ffe3b2','#ffcc9c'];
    bands.forEach((color, i) => {
      rect(p, 0, 12*i, 256, 12, color);
      if (i) for (let x = i%2; x < 256; x += 2) rect(p, x, 12*i - 1, 1, 1, color);
    });
    for (let y = -12; y <= 12; y++) {
      const w = Math.round(Math.sqrt(150 - y*y));
      rect(p, 186 - far - w, 28 + y, w*2, 1, '#fff2b8');
    }
    for (const [x,y] of [[8,26],[20,28],[81,16],[146,32],[172,34],[232,18],[244,16]]) {
      sprite(p, x - far + Math.round(4*Math.sin(t*.35+y)), y, cloud, coast);
    }
    for (let x = 0; x < 256; x += 2) {
      const h = 11 + Math.round(5*Math.sin((x+far)*.08) + 3*Math.sin((x+far)*.18));
      rect(p, x, 72-h, 2, h, '#86b3cb');
    }
    rect(p, 0, 72, 256, 72, '#438bb9');
    rect(p, 0, 86, 256, 58, '#39a3bd');
    rect(p, 0, 109, 256, 35, '#51b8be');
    for (let i = 0; i < 80; i++) {
      const x = (i*i*53+Math.round(t*2)-near+300)%269-10;
      rect(p, x, 72+(i*47)%71, 2+i%8, 1, i%3 ? '#79cdd0' : '#388eb2');
      if (i%4===0) rect(p, 180-far+Math.round((7+i*.2)*Math.sin(i*3+t)), 72+i*.8, 3+i%7, 1, '#b8e3ce');
    }
    for (const [cx,y,r] of [[54,74,62],[234,69,48]]) {
      for (let i = -r; i < r; i += 2) {
        const h = Math.round((r-Math.abs(i))*.32 + 2*Math.sin(i*.27));
        const rock = Math.round(2*Math.cos(i*.47)+1.2*Math.sin(i*.97));
        const x = cx-near+i;
        rect(p, x, y-h-2, 2, h+8+rock, rock < 0 ? coast.s : coast.b);
        rect(p, x, y-h-3, 2, h+2+rock, i < 0 ? coast.g : '#77b29b');
        rect(p, x, y-h-4, 2, 2, i%6 ? coast.l : coast.g);
        if (i%6) rect(p, x, y+6+rock, 4, 1, coast.h);
        if (h>6 && i%4) rect(p, x, y-rock-5, 2, 1, i%3 ? coast.m : coast.l);
      }
    }
    for (const [x,y] of [[13,58],[20,56],[59,51],[79,54],[84,56],[96,58],[210,55],[214,53],[251,50]]) {
      sprite(p, x-near, y, fir, coast);
    }
    sprite(p, 28-near, 51, hut, coast);
    sprite(p, 62-near, 47, hut, coast);
    sprite(p, 45-near, 27, beacon, coast);
    rect(p, 50-near+Math.round(3+2*Math.sin(t*1.5)), 32, 2, 3, '#fffef5');
    sprite(p, 222-near, 39, observatory, coast);
    for (const x of [119,131,141]) {
      const y = Math.round(19+5*Math.sin(x+t*.65));
      sprite(p, x-far, y, ['bb...bb','..b.b','...b'], coast);
    }
    const boat = 117-near+Math.round(12*Math.sin(t*.18));
    sprite(p, boat, 75+Math.round(Math.sin(2*t)), ['......b','.....wbw','....wwbww','...wwwbww','..wwwwbwww','.wwwwwbwwww','......b','prrrrrrrrrrb','.bbbbbbbbbb.','..hhhhhhh...'], coast);
  },
  delivery(p, t, total, item) {
    const { k,d,h,c } = fur;
    // A cord from Milo's paw pulls each shell into place.
    for (const x of [4,56]) {
      rect(p,x,126,11,18,k);
      rect(p,x+2,126,5,18,d);
    }
    rect(p,0,122,76,13,k);
    rect(p,0,124,74,5,h);
    for (let x=2; x<73; x+=15) rect(p,x,125,13,7,'#b56840');
    const radius = (total-1)*16;
    const ring = Math.min(1,Math.max(0,(t-1.34)/.62));
    const hop = Math.round(8*Math.sin(Math.PI*ring));
    const pull = ring ? 57-hop : 72;
    for (let j=0; j<pull; j++) {
      const x = 141-radius-((ring ? 77 : 85)-radius)*j/pull + 6*Math.sin(Math.PI*j/pull);
      rect(p,x-2,28+j,5,1,k);
      rect(p,x,28+j,1,1,h);
    }
    for (const side of [-1,1]) for (let j=0; j<25; j++) {
      rect(p,156+side*Math.round(j*(radius+7)/24)-2,j,5,1,k);
    }
    rect(p,137-radius,23,39+radius*2,10,k);
    rect(p,139-radius,25,35+radius*2,6,'#b56840');
    rect(p,139-radius,25,35+radius*2,2,h);
    for (let i=0; i<total; i++) {
      const lift = Math.min(1,Math.max(0,(t-i*.26)/.56));
      const x = 156-radius+i*32, swing = Math.round(4*Math.sin(lift*2*Math.PI));
      const y = Math.round(112-(33+Math.abs(2*i-total+1)*6)*lift-9*Math.sin(Math.PI*lift));
      rect(p,x-3,22,7,14,k);
      rect(p,x-1,23,3,12,c);
      for (let j=0; j<y-32; j++) rect(p,x-1+swing*j/(y-32),33+j,3,1,k);
      rect(p,x+swing-2,y+8,5,17,k);
      rect(p,x+swing-1,y+10,3,13,h);
      item(x+swing,y,2);
    }
    p.save();
    p.translate(7,62-hop);
    p.scale(3,3);
    home.hero(p,0,0,ring ? 'cheer' : 'idle',Math.floor(Math.min(t,2)*8));
    p.restore();
    if (ring) for (const [x,y] of [[83,105],[94,98],[211,116],[225,111]]) {
      sprite(p,x,y-Math.round(12*ring),['....kkkk','....khhk','....k..k','....k','.kkkk','khhhk','khhhk','.kkk'],{ k,h });
    }
  },
  hero(p, x, y, pose, frame) {
    const run = pose === 'run', cheer = pose === 'cheer', jump = pose === 'jump';
    const step = (frame >> 1) % 2, bob = jump ? 0 : run || cheer ? step : (frame >> 2) % 2;
    const draw = (dx: number, dy: number, rows: string[]) => sprite(p, x+dx, y+dy, rows, fur);
    draw(0, jump ? 10+step : 13+bob, ['kk','kak','kbakk','kdbbbkk','.kdddbbk','..kkkkkk']);
    draw(4, 9+bob, [
      '...kkkkkk...', '..kbahccck..', '.kbbaacchhk.', '.kdbbahcchk.',
      '.kdbbahcchk.', '.kdbbaahhbk.', '..kddbbbbk..', '...kkkkkk...',
    ]);
    const stride = run && step ? 2 : 0;
    draw(4-stride, jump ? 14 : 16, ['.kkkk.','kbaabk','kddbbk','.kkkk.']);
    draw(10+stride, jump ? 15 : run && !step ? 15 : 16, ['.kkkk.','kbaahk','kddbbk','.kkkk.']);
    draw(3, bob, [
      '.....kkkkkk....',
      '..kkkaahhhakk..',
      '.khhbaaaaaaabk.',
      '.kbdkaahcccaabk',
      '.kdbbahccccccbk',
      '.kbaahcccccccak',
      '.kbahoccckkccck',
      '.kbahccccccccck',
      '.kdbahcckttkck.',
      '..kdbahhckkak..',
      '...kkbaaaaak...',
      '.....kkkkkk....',
    ]);
    if (cheer || (!run && frame%32===31)) draw(9, 5+bob, ['.k...k.','k.k.k.k']);
    else draw(9, 4+bob, ['kk...kk','wk...wk','kk...kk']);
    if (!cheer) draw(3, 7+bob, ['..hhh..........hh','hh....h......h...']);
    const paw = ['.kkk.', 'kahbk', 'kbbdk', '.kkk.'];
    draw(cheer ? 1 : run && step ? 2 : 6, (cheer ? 6 : 11)+bob, paw);
    draw(cheer || jump || stride ? 15 : 12, (cheer ? 6 : jump ? 9+step : 11)+bob, paw);
  },
};
