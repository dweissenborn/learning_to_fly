import { rect, sprite, type Theme } from './pixels';

const coat = {
  k: '#242344', s: '#918fbd', l: '#d5daf5', w: '#fffced', p: '#ffafb1',
  n: '#de5671', b: '#235898', m: '#20c9ce',
};
const face = [
  '....kkkkkkk...',
  '..kkwwwwwwwk..',
  '.klwwwwwwwwwk.',
  'klwwwwwwwwwwk.',
  'klwwwwwwwwwwwk',
  'klwppwwwnnwwwk',
  '.kslwwwkwkwwk.',
  '..kksllwwwwk..',
  '....kkkkkkk...',
];
const foot = ['.kkkk.', 'klwwwk', '.kkkk.'];
const paw = ['.kk.', 'kwwk', 'klsk', '.kk.'];

export const airfield: Theme = {
  sky(p,t,pan) {
    const far = Math.round(pan*.09), near = Math.round(pan*.24);
    rect(p,0,0,256,144,'#449ee1');
    ['#61b7ee','#7ecbf1','#abe0f3','#d0f2ee'].forEach((c,i) => {
      const y=11+i*13;
      rect(p,0,y,256,63-y,c);
      for (let j=0; j<256; j+=4) rect(p,j,y-1,2,1,c);
    });
    // The tallest cloud has a sunny rim and a lilac shadow underneath.
    const drift = Math.round(Math.sin(.12*t)*9)-far;
    for (const [x,y,r] of [[8,53,9],[17,50,8],[47,48,11],[59,52,8],[92,50,10],[131,25,19],[147,30,17],[115,39,21],[138,43,23],[171,46,14],[160,50,10],[229,46,18],[248,51,12],[281,46,11]]) {
      for (let i=-r; i<r; i+=2) {
        const w=Math.round(Math.sqrt(r*r-i*i)), u=x+drift-w;
        rect(p,u,y+i,w*2,2,i<0?'#fff7dc':'#bad0ef');
        if (i>-r+2 && i<5) rect(p,u+3,y+i,2*w-3,2,i<-3?'#f2f6fd':'#dce7fc');
      }
    }
    for (let x=0; x<256; x+=3) {
      const d=x+far, y=58+Math.round(4*Math.sin(.064*d)+3*Math.sin(.17*d));
      rect(p,x,y,3,20,'#7fb7cc');
      rect(p,x,y+5,3,16,'#77abaf');
    }
    rect(p,0,66,256,78,'#77c5d4');
    for (let i=0; i<9; i++) rect(p,(i*37)%78,67+i*2,Math.floor(t+i)%4 ? 6 : 3,1,'#c6e8de');
    for (let x=0; x<256; x+=3) {
      const d=x+near, y=84-Math.round(d*.115+3*Math.sin(.058*d)+2*Math.sin(.26*d));
      rect(p,x,y,3,144-y,'#68a494');
      rect(p,x,y+4,3,141-y,'#7db06c');
    }
    rect(p,0,79,256,39,'#b5ca64');
    rect(p,0,81,256,4,'#ced676');
    for (let i=0; i<33; i++) {
      const x=(i*23)%309-near, y=86+(i*13)%30;
      rect(p,x,y,4+i%6,1,'#9abb5d');
      rect(p,x+1,y-1,3,1,'#cee581');
    }
    // Red hangar and the glass lookout above the runway.
    const h=152-near;
    rect(p,h,65,44,15,'#d56350');
    for(let i=0; i<5; i++) {
      rect(p,h-1+i*2,65-i*2,45-i*4,2,'#fce4b5');
      rect(p,h+16+i*2,65-i*2,29-i*4,2,'#7589a2');
    }
    rect(p,h+4,61,12,6,'#e88068');
    rect(p,h+7,62,6,4,'#ffeec9');
    rect(p,h+8,63,4,2,'#849aaa');
    rect(p,h+3,68,23,12,'#895667');
    rect(p,h+4,69,21,11,'#735875');
    rect(p,h+14,69,1,11,'#a67c78');
    for(let i=0; i<3; i++) rect(p,h+29+5*i,68,3,6,'#a1d9d2');
    const tower=h+49;
    rect(p,tower,51,11,29,'#fff2cc');
    rect(p,tower+7,51,4,29,'#d2bab0');
    rect(p,tower-4,52,19,3,'#d6ab86');
    rect(p,tower-2,44,15,8,'#5288a3');
    for(let i=0; i<3; i++) rect(p,tower-1+5*i,45,3,5,'#9be4ec');
    for (let i=0; i<3; i++) rect(p,tower+3,58+i*7,3,4,'#9aa6ad');
    rect(p,tower+5,36,1,7,'#627d8f');
    rect(p,tower-5,42,21,2,'#b5574d');
    rect(p,tower-2,40,15,2,'#eb865a');
    for(let i=0; i<22; i++) {
      const start=138-near-i*6;
      rect(p,start,82+i,26+i*3,1,'#87939e');
      rect(p,start,82+i,6,1,'#dedbbb');
      rect(p,start+23+i*3,82+i,3,1,'#dedbbb');
      if(i%6<3) rect(p,start+11+i,82+i,4,1,'#fff4cf');
    }
    const pole=75-near;
    rect(p,pole,62,2,26,'#f4edbf');
    for(let i=0; i<5; i++) {
      const dy=Math.round(i*.7*Math.sin(2*t-i*.8));
      rect(p,pole-4*i-3,62+Math.floor(i/2)+dy,4,7-i,i%2 ? '#fff7d8':'#e66e56');
    }
    // Fence posts pass faster than the runway.
    for(let i=0; i<14; i++) {
      const x=77-Math.round(pan*.43)+i*20, y=113-i;
      rect(p,x,y,21,3,'#c79e68');
      rect(p,x,y-5,4,15,'#b28459');
      rect(p,x,y-5,2,14,'#edc486');
    }
    for(let i=0; i<34; i++) {
      const x=i*11-Math.round(pan*.52), y=121+(i*i*13)%14;
      rect(p,x,y,13,24,'#5f9d64');
      rect(p,x+4,y-1,3,7,'#478762');
      rect(p,x+2,y-3,7,3,i%3?'#fff8ca':'#ffd1aa');
      rect(p,x+4,y-4,3,5,'#fffbe5');
      rect(p,x+4,y-3,3,2,'#f6b53d');
    }
  },

  hero(p,x,y,pose,frame) {
    const jump=pose==='jump', run=pose==='run', cheer=pose==='cheer';
    const stride=run ? [0,2,0,-1][frame%4] : 0;
    const bounce=jump ? 1 : (run || cheer) ? frame%2 : Number(frame%16<7);
    const draw=(a:number,b:number,rows:string[])=>sprite(p,x+a,y+b,rows,coat);
    draw(0,13-bounce,['.kkk.', 'kwwwk', 'kwllk', '.kkk.']);
    draw(3,11-bounce,['...kkkkkk..', '.kklwwwwwk.', 'klwwwwwwwsk', 'kwwwwwwwwsk', 'klllwwwwlsk', '.kssllllsk.', '..kkkkkkk..']);
    if (stride > 0) draw(3,15,['.klwk..klwk','kllsk..kllsk','kkkk....kkkk']);
    draw(3-stride,jump?14:17,foot);
    draw(10+stride,jump?16:17-(stride<0?2:0),foot);
    draw(14,cheer?9:jump?12:14-bounce,paw);
    draw(3,12-bounce,['.kkkbbbbbbbbk', 'kmmmmbmmmmmbk', '.kbkkkbbbbbk.']);
    if (run && !stride) draw(1,11,['kkk','kmmk','.kbk']);
    const top=7-bounce;
    draw(9,top-6,['..kk.', '.kwwk', '.kpwk', 'kwpwk', 'kwpwk', 'kplk.', 'kwlk.']);
    if(jump || stride>0) draw(0,top-4,['.kkkk...', 'kwwwwkk.', '.kpppwwk', '..kslllk', '....kkkkk', '......klk']);
    else draw(3,top-6,['.kk..','kwwk.','kwpwk','klpwk','.kpwk','.klwk','..klk']);
    draw(5,top,face);
    draw(10,top+2,cheer || (pose==='idle' && frame%29===18)
      ? ['.......','.k....k.', 'k.k..k.k'] : ['.k....k','wk...wk','kk...kk']);
    draw(cheer?2:jump?11:7-stride,cheer?9:13-bounce,paw);
  },
  delivery(p,t,total,item) {
    // Feed one leaf at a time to Tuft's paws. The folded wings fan out above the runway.
    const beat = Math.max(0,(t-.08)/.31);
    const feed = Math.floor(beat)+Math.max(0,2*(beat%1)-1);
    const cheer = Math.min(1,Math.max(0,(t-(total-1)*.31-.28)/.45));
    rect(p,14,106,218,9,coat.k);
    rect(p,17,108,212,5,'#ffb564');
    for (const x of [25,213]) {
      rect(p,x,115,9,12,coat.k);
      rect(p,x+2,115,5,10,'#b46248');
    }
    rect(p,27,104,38,2,'#364d65');
    p.save();
    p.translate(19,46-Math.round(40*cheer*(1-cheer)));
    p.scale(3,3);
    airfield.hero(p,0,0,cheer?'cheer':'idle',cheer ? 1 : Math.floor(t*8));
    if (!cheer) {
      sprite(p,14,12,['..kkk..','.klwwkk','kllwwwk','.kkkkk.'],coat);
      sprite(p,17,10+Number(beat%1>.55),paw,coat);
    }
    p.restore();
    const spacing = Math.min(47,Math.round(124/(total-1)));
    for (let i=0; i<total; i++) {
      const u = Math.min(1,Math.max(0,(t-.08-i*.31)/.65));
      const x = 84+Math.round(30*Math.max(0,i-feed)+(145-i*spacing)*u*u);
      const y = 93-Math.round((67-i*9)*u+88*u*(1-u));
      if (u>0) {
        rect(p,x-23,y+5,10,1,coat.w);
        rect(p,x-17,y+9,7,1,coat.w);
      }
      item(x,y,2);
      if (u>0) sprite(p,x-4,y-9,[
        '...............kk','.............kkwk','...........kkwwk','.........kkwwwok',
        '.......kkwwwwok','.....kkwwwwwook','...kkwwwwwwook','..kwwwwwwwoook',
        'kkkkkkwwwoook','......kkwwook','........kkok','..........kk',
      ],{ k:coat.k, w:coat.w, o:'#ffb564' });
    }
  },
  turf: ['#fff492','#6cc448','#995a50','#452f4e'],
};
