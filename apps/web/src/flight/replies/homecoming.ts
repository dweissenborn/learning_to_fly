import { themes } from '../../arcade/draw';
import { rect, sprite, type Pen, type Pose } from '../../arcade/pixels';
import { trainCap } from '../../arcade/wildHarbours';
import { ant, bow, fishKite } from './land';
import { islands, type Edition, type Writer } from './letters';
import { token } from './tokens';

const hosts = { zig:'airfield', flick:'reef', rusty:'australia', fern:'gull' };
export function portsFor(id:Writer):string[] {
  return ['home', islands[id].port, hosts[id]];
}

const mail = {
  zig:['A shell spins out of Milo’s letter!', 'Milo’s letter sprouts beetle wings!'],
  flick:['A fish jumps out of Milo’s letter!', 'A spotted ray swims over Milo’s letter.'],
  rusty:['Milo’s letter launches a little boat!', 'A worm waves from Milo’s letter.'],
  fern:['Milo opens the letter. Out float little hearts!', 'A crown pops up on Milo’s letter.'],
};
const captions:Record<string,string[]> = {
  fossil:['Zig presses a spiral shell into the clay.', 'A beetle leaves tiny tracks on Zig’s rock.'],
  airfield:['Tuft spins a propeller with a shell in the middle!', 'A beetle flies past Tuft’s plane!'],
  cape:['A fish leaps up to Flick’s six striped bows!', 'A ray follows Flick’s seven spotted bows.'],
  reef:['A fish leaps over Speck’s claws!', 'A spotted ray glides under Speck’s rock.'],
  rail:['Rusty’s train carries six ants over a boat.', 'Back above ground! A worm waves to eight ants.'],
  australia:['Gumnut watches a little boat sail down the creek.', 'A worm waves at Gumnut from a gum leaf.'],
  star:['Fern’s stars light up a heart between the pines.', 'Fern gives the moon a crown.'],
  gull:['Skip sees a heart and its reflection.', 'Skip balances a crown on his nose!'],
};
export function captionFor(port:string,id:Writer,e:Edition):string {
  return (port==='home'?mail[id]:captions[port])[e];
}

const ink='#241e41', milk='#fff8d6', gold='#ffce43', red='#ec4848', aqua='#92f6ef';
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const glide=(n:number)=>(1-Math.cos(Math.PI*clamp(n)))/2;
const arc=(n:number)=>Math.sin(Math.PI*clamp(n));
type Prop = (x:number,y:number,size?:number)=>void;
type Friend = (x:number,floor:number,pose?:Pose,size?:number)=>void;
type Scene = (p:Pen,t:number,e:Edition,put:Prop,friend:Friend)=>void;

function line(p:Pen,x:number,y:number,toX:number,toY:number,w:number,c:string) {
  const steps=Math.ceil(Math.max(1,Math.abs(toX-x),Math.abs(toY-y)));
  for(let i=0;i<=steps;i++) rect(p,x+(toX-x)*i/steps,y+(toY-y)*i/steps,w,w,c);
}
function glint(p:Pen,x:number,y:number,r:number) {
  rect(p,x-r,y,2*r+1,1,gold); rect(p,x,y-r,1,2*r+1,gold); rect(p,x-1,y-1,3,3,milk);
}
function water(p:Pen,t:number,top:number) {
  rect(p,0,top,256,144-top,'#197da4'); rect(p,0,top,256,7,'#56c7c5');
  rect(p,0,top,256,2,aqua);
  for(let i=0;i<36;i++) rect(p,((i*71+t*8)%264)-8,top+3+i*23%(141-top),4+i%13,1,i%2?'#3eacbc':'#84e1d9');
}
function spray(p:Pen,t:number,x:number,y:number) {
  for(const s of [-1,1]) for(let i=0;i<5;i++) {
    const a=(t*.8+i*.2)%1;
    rect(p,x+s*(9+a*25),y-(i%2?11:18)*arc(a),3,4,milk);
    rect(p,x+s*(11+a*27),y-6*arc(a),3,2,aqua);
  }
}
function shelf(p:Pen,x:number,y:number,w:number) {
  rect(p,x,y,w,144-y,ink); rect(p,x+2,y+2,w-4,142-y,'#875061');
  rect(p,x+2,y+2,w-4,6,'#ed9461'); rect(p,x+2,y+2,w-4,2,'#ffdc83');
  for(let i=0;i<w-12;i+=14) rect(p,x+5+i,y+10+(i*3)%9,6,2,'#bf6662');
}
const leaf=['.........kk','......kkkgk','...kkkyggdk','.kkyygggdk.','kyggggddk..','.kggddkk...','..kkkk.....'];
function sprig(p:Pen,x:number,y:number,s:number) {
  p.save(); p.translate(Math.round(x),Math.round(y)); p.scale(s,Math.abs(s));
  sprite(p,0,0,leaf,{ k:ink, y:'#d6f871', g:'#6fcc4b', d:'#238366' });
  p.restore();
}

// A letter on the dock opens into a different little pop-up for every stamp.
function dock(p:Pen,t:number,id:Writer,e:Edition,put:Prop,friend:Friend) {
  shelf(p,0,117,242);
  for(let i=0;i<11;i++) rect(p,7+i*22,118,2,7,'#955056');
  for(const x of [12,226]) {
    rect(p,x-6,103,14,41,ink); rect(p,x-4,105,10,39,'#a94f4d');
    rect(p,x-4,105,10,4,'#ffd16c'); rect(p,x-2,111,2,27,'#e58954');
    for(let i=0;i<3;i++) rect(p,x-7,119+i*4,16,3,milk);
  }
  const a=glide((t-.35)/1.35), pop=arc((t-.6)/1.5);
  friend(72+10*glide(t),117-12*pop,t>1.1?'cheer':'run');
  const x=166, y=81;
  for(let i=0;i<58;i++) {
    const h=Math.round(i*(1-a*2)*.51);
    rect(p,x-58+i,y+h,116-2*i,3,ink);
    if(i<56) rect(p,x-56+i,y+h+3,112-2*i,30-h,'#ac5560');
  }
  let px=x, py=y+12-47*a-12*pop;
  const size=1+Number(a>.2)+Number(a>.45);
  if(id==='flick') {
    px+=21*Math.sin(t*1.8)*a;
    if(e && a>.2) for(let i=0;i<5;i++) {
      const z=(t*.8+i*.21)%1;
      sprite(p,px-34+8*Math.sin(8*z),y-66*z,['.ww.','w..w','a..a','.aa.'],{w:milk,a:aqua});
    }
    else if(a>.2) spray(p,t,px,80);
  }
  if(id==='rusty') {
    if(e) { sprig(p,x-6,y-21*a,-2); sprig(p,x+6,y-21*a,2); }
    else {
      py+=5*Math.sin(5*t);
      if(a>.15) for(let i=0;i<5;i++) rect(p,x-31+i*13,py+20+2*Math.sin(t*4+i),14,3,aqua);
    }
  }
  if(id==='fern' && !e) for(const s of [-1,1]) put(x+s*37*a,py+10+s*5*Math.sin(t*4),1);
  if(id==='zig' && e && a>.21) for(const s of [-1,1]) {
    p.save(); p.translate(Math.round(px+14*s),Math.round(py)); p.scale(2*s,2);
    sprite(p,0,-9+Math.round(2*Math.cos(t*13)),['......kkk','....kkwwk','..kkwwwwk','.kwwwwwak','kwwwwaak.','kwaaaak..','kaaakk...','kkkk.....'],{k:ink,w:milk,a:aqua});
    p.restore();
  }
  p.save(); p.translate(Math.round(px),Math.round(py));
  if(id==='zig'&&!e) p.rotate(Math.round(a*8)*Math.PI/2);
  put(0,0,size); p.restore();
  rect(p,x-60,y,120,38,ink); rect(p,x-58,y+2,116,34,milk);
  for(const s of [-1,1]) {
    line(p,x+s*57,y+2,x,y+27,2,'#df9f68');
    for(let i=0;i<7;i++) rect(p,x-55+i*16,y+(s>0?32:3),8,3,i%2?'#2183b3':red);
  }
  rect(p,x-6,y+20,12,9,red); rect(p,x-4,y+21,5,2,'#ffa360');
  if(a>.65 && (id==='fern'&&e || id==='zig'&&!e)) for(const s of [-1,1]) glint(p,x+s*32,py+s*11,5);
}

const dig:Scene=(p,t,e,put,friend)=>{
  const a=glide(t/2.8), hit=arc((t-.3)/2.3);
  shelf(p,0,113,256); shelf(p,92,88,154);
  friend(51,113-9*hit,t>1.7?'cheer':'idle');
  if(e) {
    const x=115+90*a;
    for(let i=0;i<9*a;i++) for(const s of [-1,1]) rect(p,101+i*10,104+s*4+6*Math.sin(i*.8),4,3,ink);
    put(x,66-3*Math.sin(t*10),3);
    sprig(p,228,82,2);
  } else {
    const down=arc((t-.2)/2.4);
    if(t>1.35) {
      p.save(); p.translate(148,98); p.scale(3,3);
      sprite(p,0,0,['..rrrrrr..','.rddddddr.','rd.rrrr.dr','rdrddddrdr','rdrdrrdrdr','rddrddrd.r','.rddddddr.','..rrrrrr..'],{r:gold,d:'#5b2846'});
      p.restore();
      for(const s of [-1,1]) glint(p,163+s*27,105,4);
    }
    put(163,44+56*down,3);
    if(down>.84) spray(p,t,163,92);
  }
};

const runway:Scene=(p,t,e,put,friend)=>{
  const x=165, y=78, spin=t*4.4;
  // A red biplane faces the player. Tuft hops as the propeller starts.
  for(const side of [-1,1]) {
    rect(p,x+side*21-6,98,12,21,ink); rect(p,x+side*21-3,103,6,10,'#667495');
    rect(p,x+side*57,66,4,25,ink);
  }
  for(const dy of [-19,9]) {
    rect(p,x-72,y+dy,144,12,ink); rect(p,x-70,y+dy+2,140,8,red); rect(p,x-70,y+dy+2,140,2,'#ffaf65');
  }
  for(let i=-22;i<=22;i++) {
    const w=Math.round(Math.sqrt(510-i*i));
    rect(p,x-w,y+i,w*2,1,ink); rect(p,x-w+2,y+i,2*w-4,1,i>4?'#bc343e':red);
  }
  for(const s of [-1,1]) for(let i=3;i<=37;i++) {
    const dx=x+s*i*Math.sin(spin), dy=y+s*i*Math.cos(spin);
    rect(p,dx-4,dy-4,9,9,ink); rect(p,dx-2,dy-2,5,5,i>30?gold:'#82566a');
  }
  friend(45,115-15*arc(t/1.7),t<1.55?'jump':'cheer');
  if(e) {
    rect(p,x-7,y-7,14,14,ink); rect(p,x-5,y-5,10,10,gold); rect(p,x-4,y-4,4,4,milk);
    const a=glide(t/3);
    put(223-130*a,50-22*arc(a)+4*Math.sin(5*t),3);
  } else put(x,y,2);
};

const cape:Scene=(p,t,e,put,friend)=>{
  const x=195+12*Math.sin(t*2), y=72-44*glide(t/1.6)+4*Math.sin(t*3);
  water(p,t,111); shelf(p,0,99,83);
  line(p,64,71,x,y,1,ink);
  friend(44,99,t>1.1?'cheer':'idle');
  // The tail keeps the pattern and the number of bows from Flick's note.
  let u=x-16,v=y;
  for(let i=1;i<=(e?7:6);i++) {
    const a=x-16-i*15, b=y+6+4*Math.sin(i*.8+t*3);
    line(p,u,v,a,b,2,'#863756');
    bow(p,a,b,e);
    u=a; v=b;
  }
  fishKite(p,e,x,y,3);
  const a=glide((t-1)/2);
  const px=107+67*a;
  if(e) {rect(p,px-32,109,64,3,'#20567f'); put(px,119+Math.sin(t*3)*2,3);}
  else {spray(p,t,px,116); put(px,121-50*a-20*arc(a),3);}
};

const lagoon:Scene=(p,t,e,put,friend)=>{
  const a=glide((t-.4)/2.6);
  const x=213-97*a;
  water(p,t,89);
  shelf(p,0,86,e?65:118);
  if(e) {
    rect(p,0,80,167,13,ink); rect(p,0,82,165,7,'#ea9561');
    for(let i=0;i<15;i++) rect(p,10*i,79,12,4+i%4,'#ffc265');
    for(let i=0;i<6;i++) rect(p,64+5*i,90,6,25-i*5,'#65385b');
  }
  friend(e?70+44*a:48+35*a,(e?80:86)-8*arc(a),t>.95?'cheer':'run');
  if(e) {
    for(let i=0;i<7;i++) {
      const h=(i*.21+t*.5)%1;
      sprite(p,x+29+13*Math.sin(9*h+i),131-h*44,['.ww.','w..w','b..b','.bb.'],{w:milk,b:aqua});
    }
    put(x,116+2*Math.sin(t*4),3);
  } else {
    spray(p,t,180,98);
    for(let i=0;i<7;i++) rect(p,143+i*7,32+i*i*1.3,3,3,milk);
    p.save(); p.translate(195-Math.round(66*a),0); p.scale(-1,1);
    put(0,112-85*a-7*arc(a),3); p.restore();
  }
  for(const i of [0,1,2]) for (const s of [-1,1]) {
    const ox=222+i*12;
    line(p,ox,143,ox+s*(6+2*Math.sin(t*3+i)),131-i*7,4,i%2?'#ff7f74':'#ffc97f');
  }
};

const railway:Scene=(p,t,e,put,friend)=>{
  const a=glide((t-.3)/2.8), n=islands.rusty.letters[e].answer;
  if(e) {
    rect(p,0,66,256,78,'#442548');
    for(let i=0;i<10;i++) {
      const x=19+i*26,y=84+(i*17)%25;
      line(p,x,60,x+8,y,6,'#a65749');
      for(const s of [-1,1]) line(p,x+9,y,x+8+s*10,y+11,3,'#cc815a');
    }
  } else water(p,t,126);
  for(const x of [15,71,226]) {
    rect(p,x,66,12,78,ink); rect(p,x+2,71,5,72,'#bb6750');
    for(const s of [-1,1]) line(p,x+4,93,x+4+s*18,70,4,'#733953');
  }
  rect(p,0,62,256,12,ink); rect(p,0,64,256,7,'#d57851');
  rect(p,0,64,256,2,'#ffc969');
  for(let i=0;i<26;i++) rect(p,i*10,67,4,4,'#8e3a4c');
  friend(50,62,t>1?'cheer':'idle');
  for(let i=0;i<n;i++) {
    const x=86+i*34+36*a, y=51+(i+Math.floor(t*6))%2;
    rect(p,x-16,y+3,32,3,ink);
    // A bright carriage window keeps both riders distinct at high contrast.
    rect(p,x-14,y-23,29,17,ink); rect(p,x-12,y-21,25,12,milk);
    rect(p,x-15,y-24,31,3,'#cf3c52'); rect(p,x-13,y-25,27,2,gold);
    for(const s of [-1,1]) {
      rect(p,x+s*6-3,56,6,6,ink); rect(p,x+s*6-1,58,2,2,gold);
      ant(p,x+s*6,y-14,t);
    }
    p.save(); p.translate(Math.round(x),y); p.scale(2,2); trainCap(p,0,0); p.restore();
  }
  if(e) {
    line(p,91,142,177,125,12,'#9d514e'); line(p,96,138,174,123,3,'#e39759');
    put(141+29*a,124-21*a+3*Math.sin(t*6),3);
  } else {
    put(110+66*a,109+2*Math.sin(t*4),3);
    rect(p,63+66*a,129,68,2,aqua);
  }
};

const grove:Scene=(p,t,e,put,friend)=>{
  const a=glide((t-.4)/2.5);
  if(!e) water(p,t,116);
  line(p,2,134,86,98,20,ink); line(p,2,135,85,100,15,'#a9533f');
  line(p,2,135,85,101,4,'#e69258'); sprig(p,91,85,3);
  friend(59,105,t>2.6?'cheer':'idle');
  if(e) {
    line(p,248,134,142,103,12,ink); line(p,248,135,142,104,8,'#be6953');
    sprig(p,122,79,5); sprig(p,226,103,-3);
    put(199-49*a,74+4*Math.sin(t*6),3);
  } else {
    const x=125+65*a;
    rect(p,x-48,119,47,2,milk);
    put(x,99+3*Math.sin(t*4),3);
  }
};

const pines:Scene=(p,t,e,put,friend)=>{
  const a=glide((t-.25)/2.6), x=e?204:156;
  line(p,0,117,98,105,12,ink); line(p,0,118,98,106,4,'#d26f59');
  friend(52,115-28*arc(a),a>.85?'cheer':a>.1?'jump':'idle');
  if(e) {
    for(let j=-22;j<=22;j++) {
      const w=Math.round(Math.sqrt(515-j*j));
      rect(p,x-w,64+j,2*w,1,j<11?milk:'#ffde8e');
    }
    sprite(p,x-8,63,['kkk..........kkk','k..k........k..k','................','................','......k..k......','.......kk.......'],{k:ink});
    put(112+92*a,33-9*arc(a),3);
  } else {
    for(const sign of [-1,1]) {
      const y=86-30*a;
      line(p,x+sign*28,y,x,y+30,2,gold);
      line(p,x+sign*28,y,x,y-25,2,gold);
    }
    put(x,90-34*a,4);
  }
  const stars=e?[[155,27],[133,51],[231,74]]:[[115,34],[194,34],[111,74],[194,74],[156,102]];
  for(const [i,[sx,sy]] of stars.entries()) {
    if(t>.26*i) glint(p,sx,sy,4+Math.round(Math.sin(t*5+i)));
  }
};

const rocks:Scene=(p,t,e,put,friend)=>{
  const a=glide((t-.45)/2.4);
  water(p,t,87);
  const x=e?159:163, y=e?43:53;
  // The same stamp moves towards the water as its reflection rises.
  const cx=x+(e?51:-46)*(1-a), cy=y-8*(1-a)-6*arc(a);
  p.save(); p.translate(Math.round(cx),Math.round(155-cy)); p.scale(1,-1);
  put(0,0,2); p.restore();
  for(let j=0;j<9;j++) rect(p,cx-19+7*Math.sin(t*4+j),139-cy+j*4,29,1,j%2?'#27799b':aqua);
  const edge=e?126:92;
  for(let i=0;i<12;i++) {
    const end=edge-Math.round(10*Math.sin(i*.6)+4);
    rect(p,0,94+i*4,end,6,ink); rect(p,0,94+i*4,end-3,4,i<2?'#b1bed0':'#67779f');
    rect(p,0,94+i*4,Math.round(end*.7),3,'#8893a4');
  }
  friend(e?116:52,94,e?'idle':a>.5?'cheer':'idle');
  put(cx,cy,3);
  for(const s of [-1,1]) glint(p,cx+s*32,cy+s*11,4);
};

const scenes:Record<string,Scene> = { fossil:dig, airfield:runway, cape, reef:lagoon, rail:railway, australia:grove, star:pines, gull:rocks };

export function drawReturn(p:Pen,port:string,id:Writer,e:Edition,t:number,contrast:boolean):void {
  const theme=themes[port];
  theme.sky(p,t,0);
  if(contrast) rect(p,0,0,256,144,'#09112da6');
  const put:Prop=(x,y,size=1)=>token(p,id,e,x,y,size,t);
  const friend:Friend=(x,floor,pose='idle',size=3)=>{
    p.save(); p.translate(Math.round(x),Math.round(floor)); p.scale(size,size);
    theme.hero(p,-10,-20,pose,Math.floor(t*8));
    p.restore();
  };
  if(port==='home') dock(p,t,id,e,put,friend);
  else scenes[port](p,t,e,put,friend);
}
