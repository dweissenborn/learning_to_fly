import { rect, sprite, type Theme } from './pixels';

const lagoon = {
  n: '#3d7393', m: '#428f88', g: '#60b577', l: '#acd973', b: '#936674',
  w: '#fff3c4', s: '#c3eded', y: '#ffca6b', r: '#e28e57', h: '#f68b84',
};
const cloud = [
  '.........wwwww','.......wwwwwwww','......wwwwwwwwwws','.....wwwwwwwwwwwss..ww',
  '..wwwwwwwwwwwsssssswwwws','.wwwwwsswwsssssssssssssss','wssssssssssssssssssssssssss','....sssss...ssssssss',
];
const palm = [
  '......lllg........lll','.....ggglgg....llgggml','....gmmmgggg..lgmmmm..g',
  '...g.m...mggglmgg.......','...m..llllggggmglllg....','....llggggggmmggggggg...',
  '..llggmm.mgrbmggm.mmgg..','.ggmm.m..gryybmgmg..mgg.','ggm..m..gmrbbbmggg....g.',
  'gm.....ggm....m.mgg....g','m.....ggm......m..gm....','.....gm.m.........mg....',
  '.....m.............g....','...................m....',
];
const hut = [
  '....r............r','.....ryllyyyyyyyr','.....yyyyyyyyyyyr','....yywyywyryyyryr',
  '...yywywyryyyyryrrr','..yywywyryyyyyryryrr','.yywywyryyyyyryryrrrr','yyyryryyyrryryrryrbrrr',
  '..rbybryyybrbrbbyrbr','..bryybbbbbybrrybbbr','..bryybnnbbybrrybbbr',
  '..bryybnnbbybrrybbbr','byyyyyyyyyyyyyyyyyyyb','.bbbbbbbbbbbbbbbbbbb',
];
const hibiscus = [
  '...lg..lgggm...mgg','.lgmgllggmm...ggm','lgmmmhhrbmmhhhmmg','gmmhhhhhbrhhhhhm',
  'mm.hhyhhhrhhhhhmm','...rhhyrhrhhhrmmmg','...bhhhhrrrhhmmggg','..hhhhhhbyyywwggmm',
  '.hhhhhhrrrhhhrggm','.rhhhhhhrhhhhhmg','..rrrhhhrhhhhhgm','....brrr.hhhrrm',
];
const shell = {
  k: '#2c1e40', d: '#ad3435', r: '#fa4932', o: '#ff913c', y: '#ffcc66',
  c: '#fff4c8', w: '#ffffff', p: '#ff8177',
};
const claw = ['.k..k','kok.k','koykk','krrrk','.kdk.','..kk.'];
const eye = ['.kkk.','kycck','kcwkk','kckkk','kcykk','.kkk.','..k..'];
const flip = (rows: string[]) => rows.map(row => row.split('').reverse().join(''));
const rightClaw = flip(claw);

export const reef: Theme = {
  turf: ['#fff3a3', '#ffb346', '#dc6551', '#663354'],
  sky(p, t, pan) {
    const far = Math.round(.1*pan), shore = Math.round(.25*pan);
    const bands = ['#397fde','#549dea','#6ebdf2','#94dcef','#aadfeb','#bcece8',
      '#3384c7','#329cc5','#2cb5c1','#45cbbb','#64d8be','#7bdcc8'];
    bands.forEach((color, i) => {
      rect(p, 0, i*12, 256, 12, color);
      if (i && i!==6) for (let x = 0; x < 256; x += 4) rect(p, x+i%3, i*12 - 1, 2, 1, color);
    });
    for (const [x,y] of [[26,16],[48,19],[126,28],[141,23],[208,10],[217,14]]) {
      sprite(p, x-far+Math.round(5*Math.sin(t*.22+x)), y, cloud, lagoon);
    }
    // Sheltered lagoon. The ridge recedes behind the village.
    for (let x = 0; x < 256; x+=2) {
      const a = x+far;
      const h = Math.max(1, Math.round(6+36*Math.exp(-((a-61)**2)/2350) + 3*Math.sin(a*.17)+2*Math.cos(a*.36)));
      rect(p, x, 72-h, 2, h, a<126 ? lagoon.m : '#79acd1');
      if (a < 126) {
        rect(p, x, 72-h, 2, 2+a%5, '#68b899');
        rect(p, x, 72-h, 2, 1, '#a5d98d');
        if (h>12) rect(p, x, 72-h*.64, 2, h*.64, a%12 < 7 ? '#438c93' : '#388897');
        if (h>8) rect(p, x, 65+a%4, 2, 8-a%4, lagoon.g);
      }
    }
    // Two bands of foam catch the edge of the shallows.
    for (let i = 0; i < 34; i++) {
      const w = 98 - shore - Math.round(42*Math.sin(i*.095)) - i;
      rect(p, 0, 75+i, w, 1, '#6cdaca');
      if (i%3) rect(p, w+i%4, 75+i, 4+i%6, 1, lagoon.s);
    }
    rect(p, 0, 68, 80-shore, 7, lagoon.g);
    for (let i = 0; i < 23; i++) {
      const w = 78 - shore - Math.round(28*Math.sin(i*.15)) - i;
      if (w > 0) rect(p, 0, 75+i, w, 1, i<5 ? lagoon.y : lagoon.w);
      if (w > 4) rect(p, w+i%3, 75+i, 4, 1, lagoon.s);
    }
    for (let x = 46; x < 110; x += 8) rect(p, x-shore, 69, 2, 8, lagoon.b);
    rect(p, 45-shore, 69, 68, 2, lagoon.r);
    for (const x of [28,54,83]) sprite(p, x-shore, 57, hut, lagoon);
    for (const [x,y] of [[4,39],[18,27],[69,36]]) {
      for (let i = 0; i < 66-y; i++) {
        const a = x+11-shore-Math.round(.007*i*i);
        rect(p, a, y+7+i, 3, 1, i%4 ? lagoon.b : lagoon.r);
      }
      sprite(p, x-shore, y+Math.round(Math.sin(t*1.6+x)), palm, lagoon);
    }
    sprite(p, 238-Math.round(.04*pan), 0, palm, lagoon);
    sprite(p, 243-Math.round(.04*pan), 5, hibiscus, lagoon);
    const boat = 193-far+Math.round(9*Math.sin(t*.22));
    sprite(p, boat, 58+Math.round(Math.sin(t*2)), [
      '............b','...........yb','..........yybr','.........yyybyr','........yyyybyr',
      '.......yyyyybyyr','......yyyyyybyyr','.....yyyyyyybyyyr','....yyyyyyyybyyyy',
      '...yyyyyyyyybyyyyr','..yrrrrrrrrrbrrrrrr','............b','wwwwwwwwwwwwwwwwwww',
      '.rrrrrrrrrrrrrrrrb','...bbbbbbbbbbbbb','..sssssssssssssss',
    ], lagoon);
    for (let i = 0; i < 62; i++) {
      const x = (i*i*43+300-shore+Math.round(3*Math.sin(i+t))) % 262;
      rect(p, x, 74+(i*29)%64, 2+i%8, 1, i%4 ? '#8bdacd' : '#379fc1');
    }
    // Coral gardens below the surface.
    for (const [x,y] of [[6,120],[16,127],[81,131],[216,124],[234,117],[264,121]]) {
      rect(p, x-shore-3, y+8, 18, 3, '#5bc7bb');
      rect(p, x-shore+1, y+7, 21, 2, '#68c8b3');
      sprite(p, x-shore, y, [
        '......h...h','..h...h..hh','..hh.hhh.h...h','..hh.hhh.hhh.h','h.hhh.hhh.hh.h',
        'hhhhhh.hhhhhhh','.hhh.hhh.hh.h','...hhhhhhhhh','.....hmhhh','......mhm',
      ], lagoon);
    }
  },
  delivery(p, t, total, item) {
    const { k,o,y,c } = shell;
    const edge = 150+(total-2)*15, start = edge-total*30;
    const climb = Math.min(total+1,t*(total+1)/1.86);
    // Each shell clicks into the next riser just ahead of Speck.
    for (let i=0; i<=total; i++) {
      const x = start+i*30, w = i===total ? 256-x : 30;
      const rise = Math.max(0,Math.min(i,climb-.5));
      const top = 110-Math.round(9*(i===total ? total : rise));
      rect(p,x,top,w,144-top,k);
      rect(p,x+1,top+2,w-1,142-top,i===total ? '#d08857' : '#966078');
      rect(p,x+1,top+2,w-1,4,y);
      rect(p,x+1,top+2,w-1,1,c);
      if (i<total) item(x+15,top+18,2);
      else for (let j=0; j<22; j++) rect(p,x+3+j*17%(w-8),top+7+j*13%(132-top),4,2,j%2 ? o : y);
    }
    const hop = Math.sin(Math.PI*(climb%1));
    const x = start-15+30*climb+11*Math.max(0,climb-total);
    const foot = 110-9*Math.max(0,climb-1)-8*hop;
    p.save();
    p.translate(Math.round(x)-30,Math.round(foot)-60);
    p.scale(3,3);
    reef.hero(p,0,0,climb===total+1 ? 'cheer' : hop>.2 ? 'jump' : 'run',Math.floor(Math.min(t,2)*8));
    p.restore();
    rect(p,0,106,start,7,'#60ddd5');
    for (let j=0; j<7; j++) {
      const dx = Math.round((j*17+Math.min(t,2)*7)%start);
      rect(p,dx,105+(j*7)%12,7,1,c);
    }
    if (climb<1) for (const dx of [6,18,23]) {
      rect(p,start-dx,105-hop*(21-dx/2),3,4,'#bffaff');
    }
  },
  hero(p, x, y, pose, frame) {
    const run = pose === 'run', cheer = pose === 'cheer', jump = pose === 'jump';
    const step = (frame >> 1) % 2;
    const bob = jump ? 0 : run || cheer ? step : (frame >> 2) % 2;
    const draw = (dx: number, dy: number, rows: string[]) => sprite(p, x+dx, y+dy, rows, shell);
    // Each half skitters on the opposite beat.
    for (const left of [true,false]) {
      const wide = run && Boolean(step) === left;
      const legs = jump ? ['.kkk.','krok.', '.kkk.'] : wide
        ? ['...kkk','..koor','.krkkk','kkk..k','k...kk']
        : ['..kkkk.','.koorok','krrkkok','kk.k.kk','k..k..k'];
      draw(left ? (wide ? 0 : 2) : (wide ? 14 : 11), jump ? 14 : 15, left ? legs : flip(legs));
    }
    draw(3, 7+bob, [
      '....kkkkkk....','..kkyooyyokk..','.koyorrrroyok.','koryrryrrrrrok',
      'kroyyyyyyyyyok','kdycpkccckcpok','.kdycckkkccyk.','..kdyyyyyyyk..','...kkkrrkkk...',
      '......kk......',
    ]);
    const blink = cheer || frame%32===31;
    const eyes = blink ? ['.....','.....','.kkk.','koyok','.kkk.','..k..','..k..'] : eye;
    draw(6, 2+bob, eyes);
    draw(12, 1+bob, eyes);
    const lift = cheer ? 5+step : jump ? 7+step : 10+bob;
    draw(0, lift, claw);
    draw(15, cheer ? 6-step : lift-(run ? step : 0), rightClaw);
  },
};
