import { rect, sprite, type Theme } from './pixels';

const coast = {
  w: '#fff8da', a: '#d8e8ec', b: '#a4c2d9', d: '#536887', r: '#db6060', R: '#a0495a',
  y: '#ffcf54', g: '#e69644', l: '#9ccc75', p: '#52997c', P: '#3d7671',
};
const clouds = [
  '..........www',
  '........wwwwww.aaw',
  '.......wwwwwwwwwwwa',
  '...ww..wwwwwwwwwwwaa.ww',
  '..wwwwwwwwwwwwawwaawwwwaa',
  '..wwwwwwwaawwaaaaaawwwaaaa..aaa',
  '.awwwwaaaaaaawwaaaaaaaaabaaaaaaa',
  'aaaaaaabbbaaaaaaaaaabbbbbbbba',
  '....bbbbbbaaabbbb........bbbbbbb',
];
const fir = ['...l','...p','..lpP','...p','..lpP','.lppPP','..ppP','.lppPP','lpppPPP','...P'];
const hut = [
  '.........aa',
  '....rrrr.ww',
  '...rwwrrrrrrr',
  '..rwwwwrrrrrrr',
  '.rwwddwwrrrrrrr',
  'RwwwaawwwRRRRRRR',
  '.wwwwwwwaaaaaaa',
  '.wwddwwwaddadda',
  '.wwddwwwaddadda',
  '.wwddwwwaaaaaaa',
];
const ferry = [
  '.............d',
  '......rr.....d',
  '......dd.....dw',
  '.....wwwwwwwwwww',
  '.....ydbwdbwdbwy',
  '.....yyyyyyyyyyy',
  '..wwwwwwwwwwwwwwwwww.',
  '..yyddyddyddyddyddyyd',
  '..yybbybbybbybbybbyyg',
  '.yyyyyyyyyyyyyyyyyyggg',
  'rrrrrrrrrrrrrrrrrrrrrr',
  '.RRrrrrrrrrrrrrrrrrRR',
  '...dddddddddddddddd',
];
const fur = {
  k: '#14253d', b: '#506588', s: '#869dbb', f: '#c3d1db', w: '#fff9df',
  n: '#2e2333', h: '#ae6142', p: '#ff897d', g: '#ffd17d',
};
const skip = [
  '....kkkkkk',
  '..kkgwwwwwkk',
  '.kgwffffffwfk',
  '.kwffbsfffffk',
  'kgfbsffkkkfffk',
  'kwffffknwnkffk',
  'kffsbwknnnkwwwk',
  'ksffffkhhnwwnnn',
  'ksfffwwkkwwwknk',
  '.ksbbbwwwbwwnwk',
  '..ssffbbwwnnwk',
  '..sfffwwwbwwk',
  '..bsfwwbwwwk',
];
const pup = [
  '.....kkkkkkk', '...kkwwwwwwwkk', '..kwwfffsffsfsk', '.kwwfffffffffssk',
  '.kwfffffffffffsk', 'kwffkkkfffkkkffsk', 'kfffwnnfffwnnffsk', 'kfffknnfffknnffsk',
  'kfffkkkwwwkkkffsk', 'kfppwwwnnnwwwppsk', '.ksffwwwkwwwffsk', '..kbswwnpnwwsbk',
  '...kswwwkwwwsk', '...kbfwwwwwfbk', '..ksbfwwwwwfbsk', '..kbbssfffssbbk', '...kkkkkkkkkkk',
];

export const gull: Theme = {
  turf: ['#effb89', '#70bc52', '#a46950', '#4c3650'],
  sky(p, t, pan) {
    const { w, a, d } = coast;
    const drift = Math.round(pan * .1);
    // Bands of morning haze in the sky and shallow water.
    for (const [y, color] of [[0,'#539ddb'],[12,'#69b6e8'],[25,'#87cbee'],[39,'#a5ddf0'],[48,'#cae8ec'],
      [54,'#5498c8'],[63,'#439ec6'],[75,'#37acc2'],[93,'#3cbabd'],[113,'#53c6b8'],[131,'#78d4bc']] as const) {
      rect(p, 0, y, 256, 144-y, color);
      if (y && y !== 54) for (let i = 0; i < 256; i += 4) rect(p, i + (i%8 ? 1 : 0), y-1, 1, 1, color);
    }
    const sun = 26 - Math.round(pan * .025);
    for (const [r, color] of [[13,'#ffdf98'],[10,'#ffedaf'],[8,w]] as const) {
      for (let y = -r; y <= r; y++) {
        const dx = Math.round(Math.sqrt(r*r - y*y));
        rect(p, sun-dx, 17+y, dx*2+1, 1, color);
      }
    }
    for (const [x,y] of [[4,19],[47,7],[83,33],[133,16],[164,16],[219,4],[269,26]]) {
      sprite(p, (x + 50 - drift + Math.floor(t*1.1)) % 310 - 50, y, clouds, coast);
    }
    for (let i = 0; i < 3; i++) {
      const up = (Math.floor(t*3)+i)%6 < 4;
      sprite(p, 280 - (115+i*11+Math.floor(t*5)+drift)%300, 8+i*4,
        up ? ['dd.....dd','.ww...ww','...wwww'] : ['...www','.ww...ww','d.......d'], coast);
    }
    for (let i = 0; i < 69; i++) {
      const y = 48 + Math.round(4 * Math.sin(i*.21) + 2 * Math.cos(i*.52)), x = i*4-drift;
      rect(p, x, y, 4, 54-y, '#87a8c0');
      rect(p, x, y-1, 4, 1, '#93bfb6');
      if (i%3 && y < 51) rect(p, x, y, 1 + i%3, 2, '#a0bfd0');
    }
    for (let i = 0; i < 103; i++) {
      const y = 55+i*31%88, x = (i*89+260-Math.round(pan*.21))%260;
      const dx = Math.round(3*Math.sin(t*1.5+i));
      rect(p, x + dx, y, 2 + i%9, 1, i%3 ? '#7bd3d7' : '#5aacc1');
      if (i < 33) rect(p, sun + (i*13%31)-15 + dx, 55+i*2, i%8+2, 1, i%3 ? a : w);
    }

    // Broken granite cliffs, bright grass and white water at their feet.
    const bluff = (x: number, floor: number, heights: number[]) => {
      heights.forEach((h,i) => {
        const u = x+i*5, y = floor-h;
        rect(p, u,y,5,h, ['#8097b1','#687fa2','#8c9dac','#7994a8'][i%4]);
        const grass = 2 + Math.floor(h/6);
        const edge = i%3 ? '#a6adb1' : '#c3b9aa';
        rect(p, u,y+grass,2,Math.round(h*.34), edge);
        rect(p, u-2,y+grass+2,3,Math.round(h*.2), edge);
        rect(p, u-3,y+grass+4,2,1, '#e6cb9a');
        rect(p, u,y,5,grass, '#7fa35c');
        rect(p, u,y-1,5,2, '#bbd764');
        rect(p, u-1,y+2,3,1, '#a1c359');
        if (i%5 === 2) rect(p, u+3,y+3,1,1,w);
        rect(p, u+1,floor,5,1, i%3 ? '#adede3' : w);
      });
    };
    const rock = 40 - Math.round(pan*.2);
    bluff(rock, 70, [3,6,9,12,13,14,14,14,13,11,8,8,4]);
    sprite(p, rock+27, 34, [
      '....r','...rrr','..rrrRR','.RRRRRRR','..dwydb','..dwwdb','.ddddddd',
      '..wwwaa','..wwwaa','..rrrRR','..rrrRR','.rrrrrRRR','.wwwwwaaa','.wwddwaaa',
      '.wwddwaaa','.rrrrrRRR','rrrrrrrRRR','rrrrrrrRRR','wwwwwwwaaa','wwwddwwaaa','wwwddwwaaa','wwwwwwwaaa',
    ], coast);
    const hill = 165 - Math.round(pan*.32);
    bluff(hill, 72, [3,8,13,14,17,21,21,25,26,28,29,29,29,31,33,33,32,31,30,32,35,35,36,36,40,39,38,38,37,35,32]);
    for (const [x,y] of [[25,43],[32,39],[38,38],[64,30],[70,30],[94,29],[110,27],[117,25],[122,24]]) sprite(p,hill+x,y,fir,coast);
    sprite(p,hill+43,33,hut,coast);
    sprite(p,hill+80,31,hut,coast);
    for (let i = 0; i < 6; i++) {
      rect(p, hill-2+i*5, 68, 2, 12, d);
      rect(p, hill-2+i*5, 68, 1, 10, '#d19064');
    }
    rect(p, hill-3, 70, 30, 2, '#efc588');
    rect(p, hill-3, 72, 30, 2, '#926373');
    const boat = hill-26, bob = Math.round(Math.sin(t*2));
    rect(p, boat+1, 79, 20, 2, '#377eab');
    sprite(p, boat, 66+bob, ferry, coast);
    for (let i = 0; i < 4; i++) rect(p, boat + i*3 + Math.round(Math.sin(t*2+i)*2), 82+i*2, 10-i*2, 1, i%2 ? '#c8e393' : '#84cfc0');

    // Wildflowers on the near lip of Gull Meadow.
    const meadow = 194 - Math.round(pan*.52);
    for (let i = 0; i < 19; i++) {
      const x = meadow+i*5, h = Math.round(10*Math.sin(i*.18)+3*Math.sin(i*.8));
      if (h <= 0) continue;
      rect(p,x,144-h,5,h,'#519d80');
      rect(p,x,143-h,5,2,'#8cc76d');
      if (i%3 === 1) sprite(p,x,139-h,['.w','wyw','.w','.pl'], coast);
    }
  },

  hero(p, x, y, pose, frame) {
    const run = pose === 'run', jump = pose === 'jump', cheer = pose === 'cheer';
    const lift = frame % 4 < 2;
    const head = y + (jump ? 0 : cheer ? 1 : run ? lift ? 3 : 4 : frame % 12 < 6 ? 2 : 3);
    const tail = jump || (run && lift)
      ? ['.kk..kk', 'kffkkfk', 'ksffsfk', '.ksffsk', '..kssskkkkkkkk', '..kbssfffgfffgk']
      : ['', '', '........kkkkkk', 'kk..kk.kffffffk', 'kfkkfkkffffffffk', 'kfffsfffgffffffk'];
    sprite(p,x,y+8,[...tail,
      '.kbsffsfffffffwk','..kssfffbffffwwk','...kbbssfffwwwk',
      '....kkbbsswwwk','......kbbbbbkk','.......kkkkk',
    ],fur);
    sprite(p,x+5,head,skip,fur);
    if (!run && !jump && (cheer || frame%23 === 17)) sprite(p,x+11,head+4,
      ['ffffff','ffffff','.kkkff','kfffk','ffff'],fur);
    if (cheer) sprite(p,x+14,head+10,['nnnn','nppn','.kk'],fur);
    const wave = cheer || jump;
    sprite(p,x+(wave ? 2 : run && lift ? 11 : 6),y+(wave ? (lift ? 8 : 10) : 14),
      wave ? ['.kk','kffk','kfsfk','.kfsfk','.kbssf','..kkbs','....kk'] :
      run && lift ? ['.kk','kffkk','ksfffkk','.kbsfffk','..kkkkk'] :
        ['....kk','...kffk','..kfffk','.kfsfk','ksbbk','.kkk'],fur);
  },

  delivery(p, t, total, item) {
    const [light,grass] = gull.turf;
    const ramp = (n: number) => Math.min(1,Math.max(0,n));
    const slope = (x: number) => 72 + Math.round(14*ramp((x-57)/40)**1.4);
    for (let x=0; x<256; x+=2) {
      const y = slope(x);
      rect(p,x,y,2,144-y,'#a5d850');
      rect(p,x,y,2,2+x%6,light);
      rect(p,x,y+8+15*ramp((x-54)/42),2,64,grass);
      rect(p,x,112+19*ramp(x/80),2,32,'#519d68');
    }
    for (let i=0;i<36;i++) {
      const x=(i*37+i*i*3)%89, y=slope(x)+8+i*17%(124-slope(x));
      sprite(p,x,y,i%3 ? ['l..l','.pl'] : ['.ww','wyyw','.ww','..P.l','lpPp'],coast);
    }
    for (const [x,y] of [[4,119],[18,131],[30,122],[63,132],[79,125]]) {
      sprite(p,x,y,['...www','wwwwwwww','wwyyygww','wwwggwww','..wwwP','....P..ll','ll..P.llp','pllpPpp','.ppPP'],coast);
    }
    // The last berry rolls onto a gingham blanket beside the others.
    rect(p,95,97,154,39,coast.P);
    rect(p,96,96,152,37,coast.w);
    for (let x=96;x<248;x+=10) rect(p,x,96,5,37,'#a0e5d9');
    for (let y=98;y<132;y+=10) {
      rect(p,96,y,152,5,'#a0e5d9');
      for (let x=96;x<248;x+=10) rect(p,x,y,5,5,'#6bc9c6');
    }
    for (let x=98;x<248;x+=5) rect(p,x,133,2,4,coast.w);

    const nudge = Math.sin(ramp(t/.46)*Math.PI);
    rect(p,14,71,39,4,coast.p);
    p.save();
    p.translate(4+Math.round(nudge*9),12); p.scale(3,3);
    gull.hero(p,0,0,t<.4 ? 'run' : t<1.25 ? 'idle' : 'cheer',Math.floor(Math.min(t,2)*8));
    p.restore();
    for (const [i,x] of [129,209].entries()) {
      const hop = Math.sin(ramp((t-1.15-i*.2)/.6)*Math.PI);
      rect(p,x-15,93,30,4,coast.p);
      p.save();
      p.translate(x-17,61-Math.round(14*hop)); p.scale(2,2);
      sprite(p,0,0,pup,i ? fur : { ...fur, f:'#fff6d9', s:'#ddd4bc' });
      for (const side of [-1,1]) {
        p.save();
        p.translate(side===1 ? 13 : 4,13); p.scale(side,1);
        sprite(p,0,-3,['.bbbbb','bb','..bbb'],fur);
        sprite(p,0,hop>.2 ? -5 : 0,hop>.2 ? ['...kk','..kffk','.kffsk','kffsk','fbsk','.kk']
          : ['kk','sfkk','bsffk','.kkk'],fur);
        p.restore();
      }
      p.restore();
    }
    const roll = (1-Math.cos(ramp((t-.23)/1.1)*Math.PI))/2;
    const land = Math.sin(ramp((t-1.33)/.42)*Math.PI);
    for (let i=0;i<total;i++) {
      const target = 172 + (i-(total-1)/2)*30;
      const x = i ? target : Math.round(74+(target-74)*roll);
      const floor = 114-Math.round(50*ramp((112-x)/38));
      const y = floor-(i ? 0 : Math.round(7*land));
      rect(p,x-9,floor+10,20,3,coast.p);
      if (i) { item(x,y,2); continue; }
      p.save();
      p.translate(x,y+3); p.rotate(Math.round(roll*4)*Math.PI/2); p.translate(-x,-y-3);
      item(x,y,2);
      p.restore();
    }
  },
};
