import { rect, sprite, type Theme } from './pixels';

const fur = {
  k: '#20203c', s: '#636483', g: '#a0afc8', l: '#d3ddea', w: '#fff8df',
  p: '#ff9991', a: '#da4054', o: '#ff9a41',
};
const head = [
  '.......k..k.........',
  '..kkkkklkkllkk.kkk..',
  '.klwwllllgggglkglgk.',
  'klwpwlllggggggglwpgk',
  'klppwlgggggggggggpgk',
  'klppwggggggggggggpsk',
  'kgwwlggggkkgggggkkgk',
  '.kgsksgggwkggkkgwksk',
  '..kkksgggkkgksskggk.',
  '.....ksgppgwkkkkppk.',
  '......ksggwwksswwk..',
  '.......kssgwwkwwk...',
  '.........kkkkkkk....',
];
const asleep = [
  ...head.slice(0,6),
  'kgwwlggggggggggggsgk',
  '.kgsksggkggkgggkggkk',
  '..kkksgggkkgkkkgkkk.',
  '.....ksgppgwklkkppk.',
  '.....ksgggwwkkkwwk..',
  '......ksgwwwwwwwwk..',
  '.......kswwkwwkwwk..',
  '........kswwkkwwk...',
  '.........kwwwwwwk...',
  '..........kkkkkk....',
];
const foot = ['.kkk.', 'ksglk', '.kkk.'];
const paw = ['.kk.', 'kllk', 'kgsk', '.kk.'];
const gumTree = [
  '.....www.....','...wwwwwgg...','..wwggggggg..','..gggggssgww.',
  '.ggsgsssggggg','...s.sbgssss.', '....bbtbb....','......bt.....',
  '......tb.....','......tb.....','..sssstbsss..',
];
const grove = { w:'#c1c86f', g:'#7eaa6c', s:'#568973', b:'#b79176', t:'#f3d69a' };

export const australia: Theme = {
  sky(p,t,pan) {
    const far = Math.round(pan * .09), near = Math.round(pan * .27);
    // The pink cloud bank behind Red Rock.
    rect(p,0,0,256,144,'#65b5e7');
    ['#88cdeb','#abdfef','#f6dfc1'].forEach((color,i) => {
      const y = 15 + i*14;
      rect(p,0,y,256,55-y,color);
      for (let x = 0; x < 256; x+=4) rect(p,x,y-1,2,1,color);
    });
    for (const [x,y] of [[82,17],[183,33],[265,12]]) {
      const u = x - far - Math.floor(t*2)%332;
      for (const a of [u,u+332]) {
        if (a < -60 || a > 256) continue;
        for (const [dx,dy,w] of [[5,6,14],[16,2,17],[20,0,9],[31,4,11],[34,7,15],[0,10,57]]) {
          rect(p,a+dx,y+dy,w,12-dy,'#fff3d5');
          rect(p,a+dx,y+dy+2,w,11-dy,'#ffd5bf');
        }
        rect(p,a+10,y+12,35,2,'#dfaabb');
      }
    }
    rect(p,0,53,256,91,'#61aecb');
    rect(p,0,61,256,83,'#70c9c9');
    for (let i=0; i<18; i++) rect(p,128+(i*43)%119,54+i%8*2,2+(i%5),1,
      Math.floor(t*2+i)%5 ? '#89dada' : '#fff4d2');

    // Sandstone ledges catch the sun on the seaward edge.
    for (let i=7; i>=0; i--) {
      const x = 22*i - far - 13, y = 19 + 5*i + (i%2)*3;
      rect(p,x,y,33,65-y,'#bd796a');
      rect(p,x,y+4,17,61-y,'#98677a');
      rect(p,x,y,29,3,'#f3a069');
      rect(p,x+27,y+2,6,17,'#f6ae72');
      rect(p,x+17,y+8,2,17,'#a56a69');
      rect(p,x+26,y+12,2,8,'#f3a069');
      rect(p,x+20,y+3,4,10+i%4,'#e89066');
      rect(p,x+16,y+9,14,2,'#d98563');
      rect(p,x+2,y-3,21,3,'#738768');
      rect(p,x+6,y-5,7,2,'#aabb74');
    }
    for (let i=0; i<15; i++) {
      const x=12*i-far-10, y=39+i*2+i%3;
      rect(p,x,y,19,74-y,'#668c73');
      rect(p,x+4,y-2,10,4,'#a6b966');
    }
    // The bay narrows into a bend in the creek.
    rect(p,0,72,256,72,'#72baa9');
    for (let y=65; y<144; y++) {
      const bank = Math.round(137-near*.58-(y-85)*.85+14*Math.sin((y-85)/11));
      const width = Math.round(18+(y-65)*.52);
      rect(p,0,y,bank,1,'#89aa68');
      rect(p,bank-11,y,8,1,'#a6b761');
      rect(p,bank-4,y,6,1,'#f9d494');
      if (y>78) rect(p,bank+width-6,y,6,1,'#60a69c');
      if (y>74) rect(p,bank+width,y,256,1,'#65966c');
      if (y%4===0) rect(p,bank+3+Math.floor(t*2+y)%12,y,6,1,'#b5e3c5');
    }
    for (const [x,y] of [[11,56],[40,49],[92,53],[90,101],[190,74],[221,81],[80,86],[53,103],[25,91],[203,99],[239,103],[268,85]]) {
      sprite(p,x-near,y,gumTree,grove);
      sprite(p,x-near+12,y+4,gumTree,grove);
    }
    for (const [x,y] of [[65,54],[104,64],[44,71]]) {
      const u=x-near;
      rect(p,u,y,24,12,'#f6cf92');
      rect(p,u,y+1,24,3,'#dfaa78');
      rect(p,u+3,y+4,7,7,'#fff3c7');
      rect(p,u+4,y+5,5,5,'#779697');
      rect(p,u+6,y+5,1,5,'#f6cf92');
      rect(p,u+16,y-8,3,5,'#9b6561');
      rect(p,u+14,y+3,5,9,'#936e62');
      for (let i=0; i<4; i++) rect(p,u+4-2*i,y-6+2*i,16+i*4,2,i===3?'#ae6260':'#e78959');
    }
    for (let i=0; i<10; i++) {
      const x=118-Math.round(near*.58)+i*8, y=90+Math.round((i-4.5)**2/6);
      rect(p,x,y,8,4,'#a76d55');
      rect(p,x,y,8,1,'#db995f');
      rect(p,x,y-6,8,2,'#edb76e');
      rect(p,x,y-5,2,6,'#cb925a');
      if (i===2 || i===7) rect(p,x,y+4,4,12,'#956859');
    }
    // White gum bark, hanging leaves, and golden wattle.
    const gum = 240-near;
    for (let i=0; i<19; i++) {
      const x=gum+Math.round(5*Math.sin(i*.47));
      rect(p,x,8*i,18,8,'#d8a98e');
      rect(p,x+3,8*i,10,8,'#ffe2b5');
      if(i%3===0) rect(p,x,8*i,5,5,'#bd8e79');
      rect(p,x+10,8*i,4,3,'#eac297');
    }
    for (let i=0; i<17; i++) {
      const x=gum-52+i*6, y=(i*17)%24;
      rect(p,x,0,9,y+6,'#5a8c65');
      rect(p,x+3,0,5,y+3,'#477b61');
      if(i%5===1) sprite(p,x-1,y+2,['.www.','wpppw','wpqpw','wpppw','.www.'],{w:'#ffefbd',p:'#ffdc82',q:'#e59546'});
      rect(p,x+3,y+6,4,7,'#719b52');
      rect(p,x+4+Math.round(Math.sin(t*2+i)),y+13,2,4,'#a3b34a');
    }
    for (let i=0; i<19; i++) {
      const x=19*i-near, y=120+(i*7)%17;
      rect(p,x,y,20,24,'#427d67');
      rect(p,x+3,y-3,12,4,'#73a053');
      rect(p,x+6,y-4,3,3,'#f6b752');
      rect(p,x+11,y,3,2,'#ffdc6b');
      rect(p,x+2,y+4,4,2,'#58945b');
    }
  },
  hero(p,x,y,pose,frame) {
    const run=pose==='run', joy=pose==='cheer', air=pose==='jump';
    const step=run ? [0,1,0,-1][frame%4] : 0;
    const lift=(joy || run) ? frame%2 : Number(air);
    sprite(p,x+4,y+11-lift,['..kkkkkkkk.', '.kggggggggk', 'kggggwwwwgk', 'kgggwwwwwsk', 'ksggwwwwwsk', '.kssggggsk.', '..kkkkkkk..'],fur);
    if (step>0) sprite(p,x+4,y+14,['.kgk....kgk', 'ksgk....ksgk','kkk......kkk'],fur);
    sprite(p,x+5-3*step,y+(air?14:17)-lift,foot,fur);
    sprite(p,x+11+3*step,y+(air?16:step<0?15:17),foot,fur);
    if (!joy) sprite(p,x+14,y+(air?12:14)-lift,paw,fur);
    sprite(p,x+1,y+12-lift,['.kkkkkkkkkkkkk', 'koooaaaaaaaaak', '.kaaakkkoookk.', 'kkak..........'],fur);
    if (run && !step) sprite(p,x,y+11,['.kkk','koook','kaaak'],fur);
    const top=y+(run || air || joy ? 1-lift : Number(frame%16<8));
    sprite(p,x,top,head,fur);
    if (joy || (pose==='idle' && frame%27===25)) {
      for (const a of [9,16]) {
        rect(p,x+a,top+6,2,3,fur.g);
        rect(p,x+a,top+7,2,1,fur.k);
        if (joy) rect(p,x+a-1,top+8,1,1,fur.k);
      }
    }
    if (joy) sprite(p,x+16,y+10-lift,paw,fur);
    sprite(p,x+(joy?2:air?11:6+3*step),y+(joy?10:14)-lift,paw,fur);
  },
  delivery(p,t,total,item) {
    const rest = Math.min(1, Math.max(0, (t-.87)/.63));
    const sink = Math.round(4*rest);
    // A gum branch holds a soft pillow with enough room for every leaf.
    const w = Math.max(110, total*30+12), left = 128-w/2;
    rect(p,left-10,114,266-left,13,'#7a4451');
    rect(p,left-13,111,269-left,10,'#ba6d45');
    rect(p,left-10,111,266-left,3,'#ffb969');
    for (let x=left; x<245; x+=26) rect(p,x,116+(x%3),13,2,'#8e4f42');
    rect(p,left-6,85+sink,w+12,22-sink,fur.k);
    rect(p,left-3,79+sink,w+6,33-sink,fur.k);
    rect(p,left,76+sink,w,39-sink,fur.k);
    rect(p,left-3,87+sink,w+6,18-sink,'#ffcb67');
    rect(p,left,81+sink,w,28-sink,'#fab355');
    rect(p,left+3,79+sink,w-6,33-sink,'#ffd778');
    rect(p,left+4,82+sink,w-8,24,fur.w);
    for (const x of [left+6,left+w-9]) {
      rect(p,x,89,3,12,'#ffd778');
      rect(p,x,92,3,5,'#ffae57');
    }

    p.save();
    p.translate(77,24+Math.round(8*rest));
    p.scale(3,3);
    sprite(p,0,7,[
      '.....kkkkkkkk...', '...kklllllgggk..', '..kllgggggggggk.', '.klgggggggggggk.',
      'klgggggggggggsk.', 'kggggkkggggsssk.', 'ksggkllkkgsssk..', '.kssgssgksssk...',
      '..kkkggskkkk....', '.....kkk........',
    ],fur);
    sprite(p,10,10,['...kkkaak','..kaaooak','.kooaaak.','kaaaakk..','.kkkaak..'],fur);
    const down = Math.round(rest*2);
    sprite(p,12,down,rest>.4 ? asleep : head,fur);
    sprite(p,12,12+Math.round(rest*2),paw,fur);
    sprite(p,28,12+Math.round(rest*2),paw,fur);
    if (t>1.35) sprite(p,31,5-Math.round(5*Math.min(1,(t-1.35)/.6)),[
      '.kk.kk.','kppkppk','kwppaak','kppaaak','.kaaak.','..kak..','...k...',
    ],fur);
    p.restore();
    for (let i=0; i<total; i++) {
      const u = Math.min(1,Math.max(0,(t-i*.11)/.54));
      const offset = i-(total-1)/2;
      item(128+Math.round(offset*(30+9*(1-u))),96+sink-Math.round((1-u)*21),2);
    }
  },
  turf: ['#ffed76','#8cbc39','#b46046','#562e48'],
};
