import { rect, sprite, type Pen } from '../../arcade/pixels';
import { crab, shore } from '../flagArt';
import type { Parade } from '../flagPlay';
import { backdrop, loop, moonPerformance } from '../moonArt';
import type { Encore } from '../moonStory';
import { clamp, cream, ease, gold, ink, line, mix, pool, shine } from './land';
import type { Edition, Writer } from './letters';
import { token } from './tokens';

export type Guest = { id:Writer; e:Edition; action:string; line:string };

// These little close-ups come after the earned performance. Each show
// and parade has its own two visitors. Nothing new hangs on a hook,
// takes a flag, or changes the wave or the order of the player's flags.
export const moonFinds: Record<Encore,Guest[]> = {
  flowers: [
    {id:'zig',e:1,action:'Call the beetle',line:'The beetle lands. The upside-down garden is a swing!'},
    {id:'rusty',e:1,action:'Wake the worm',line:'A worm waves from the roots. Loop waves back.'},
  ],
  rings: [
    {id:'rusty',e:0,action:'Launch the boat',line:'The boat sails between the moon and its twin.'},
    {id:'fern',e:0,action:'Send a heart',line:'Loop catches a heart. Its twin shimmers in the pond.'},
  ],
  splashes: [
    {id:'flick',e:0,action:'Call the fish',line:'A fish leaps past the paper whale!'},
    {id:'flick',e:1,action:'Call the ray',line:'The ray glides under the whale. Spots ripple in the sea.'},
  ],
  stars: [
    {id:'fern',e:1,action:'Lift the crown',line:'Loop puts the crown on the tip of the paper moon.'},
    {id:'zig',e:0,action:'Spin the shell',line:'A shell spins out of the waves. A little pink moon!'},
  ],
};
export const flagFinds: Record<Parade,Guest[]> = {
  speck: [
    {id:'flick',e:1,action:'Call the ray',line:'Speck copies the spots on the ray. Dot, dot, slide!'},
    {id:'zig',e:0,action:'Roll the shell',line:'Speck follows the shell. The dots curl into a spiral.'},
  ],
  zip: [
    {id:'flick',e:0,action:'Call the fish',line:'Up goes the ribbon. The fish jumps right over it!'},
    {id:'rusty',e:1,action:'Call the worm',line:'Zip’s ribbon zigzags. So does the worm!'},
  ],
  pearl: [
    {id:'fern',e:0,action:'Send a heart',line:'Pearl blows a rainbow bubble around the heart.'},
    {id:'fern',e:1,action:'Float the crown',line:'Up goes the bubble. A crown floats down on Pearl.'},
  ],
  sun: [
    {id:'rusty',e:0,action:'Launch the boat',line:'The sail lights up. Three crabs wave to the boat!'},
    {id:'flick',e:0,action:'Call the fish',line:'The fish jumps from sunbeam to sunbeam. All three crabs cheer!'},
  ],
  leaf: [
    {id:'zig',e:1,action:'Call the beetle',line:'The beetle catches the berry. The crabs clap along.'},
    {id:'rusty',e:1,action:'Wake the worm',line:'The berry bounces. A worm pops up for a bite!'},
  ],
};

function oval(p:Pen,x:number,y:number,w:number,h:number,c:string) {
  for(let i=-h;i<=h;i++){
    const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
    rect(p,x-r,y+i,2*r+1,1,c);
  }
}

export function drawMoonGuest(p:Pen,show:Encore,wave:number,id:Writer,e:Edition,t:number,contrast:boolean) {
  const pond=show==='flowers'||show==='rings', u=ease(t/3.3);
  if(contrast) rect(p,0,0,256,144,'#151934');
  else backdrop(p,pond?'pond':'sea',t,show);
  const x=show==='rings' && id==='fern'?39:54;
  const lift=show==='flowers' && id==='rusty'?Math.abs(Math.sin(t*Math.PI)):0;
  loop(p,x,38+8*lift,t,2);
  // Zoom in on the prop without claiming a new choice of bat group.
  if (show==='flowers') {
    moonPerformance(p,t,show,wave);
    if(id==='zig') {
      const angle=Math.sin(t*4)*.28;
      p.save();p.translate(199,79);p.rotate(angle);
      token(p,id,e,0,46*ease(t/2),2,t);
      p.restore();
    } else {
      token(p,id,e,161,81-22*u+5*Math.sin(t*5),3,t);
    }
  } else if(show==='rings') {
    if(id==='rusty') {
      moonPerformance(p,t,show,wave,51);
      token(p,id,e,mix(34,128,u),82+2*Math.sin(4*t),3,t);
    } else {
      moonPerformance(p,t,show,wave);
      const hx=mix(189,24,u),hy=76-30*Math.sin(Math.PI*u);
      token(p,id,e,hx,hy,2,t);
      p.save();p.translate(Math.round(hx),114);p.scale(1,-.72);
      token(p,id,e,0,0,2,t);p.restore();
      for (let i=-3;i<=3;i++) rect(p,hx-17+3*Math.sin(t*4+i),114+4*i,34,1,'#583579');
    }
  } else if(show==='splashes') {
    p.save();p.translate(0,e?-25:-4);moonPerformance(p,t,show,wave);p.restore();
    const x=mix(42,211,u), y=e?115+3*Math.sin(3*t):94-55*Math.sin(Math.PI*u)-19*u;
    token(p,id,e,x,y,3,t);
    if (e) for(let i=1;i<=6;i++) oval(p,x-i*16-17,120+4*Math.sin(t*5+i),4,2,cream);
    else for(const side of [-1,1]) shine(p,x+side*26,y+8+side*15);
  } else {
    moonPerformance(p,t,show,wave);
    const x=id==='fern'?mix(198,129,u):178+24*Math.cos(Math.PI*2*u);
    const y=id==='fern'?mix(115,54,u):111-53*u+10*Math.sin(Math.PI*4*u);
    if(id==='zig') {
      p.save();p.translate(Math.round(x),Math.round(y));p.rotate(Math.PI*4*u);
      token(p,id,e,0,0,3,t);p.restore();
    } else token(p,id,e,x,y,3,t);
    if(t<3.6) shine(p,x+25,y-8,4);
  }
}

function bubble(p:Pen,x:number,y:number,r:number) {
  oval(p,x,y,r,r,'#613684');
  oval(p,x,y,r-2,r-2,cream);
  oval(p,x,y,r-4,r-4,'#96e7fb');
  for(let i=0;i<5;i++) {
    const c=['#f15e96','#ffbb42','#78de70','#4786ef','#9861d8'][i];
    for(let j=0;j<=96;j++) {
      const a=j*Math.PI/96;
      rect(p,x+(r-7-3*i)*Math.cos(a),y-(r-7-3*i)*Math.sin(a),3,3,c);
    }
  }
  oval(p,x-r*.7,y-r*.5,3,4,'#fff');
  shine(p,x+r*.63,y+r*.63);
}

function berry(p:Pen,x:number,y:number) {
  p.save();p.translate(Math.round(x),Math.round(y));p.scale(2,2);
  sprite(p,-5,-5,[
    '...kk...kk','..kggkkkgk','...kggggk.','.kkkkgkkkk','kuwpuuuprk','kupuuuukrk',
    'kuuuuuurrk','.kruuurkk.','..krrrkk..','...kkk....',
  ],{k:ink,g:'#90e756',w:cream,u:'#e3436c',p:'#ffa2b9',r:'#942e58'});
  p.restore();
}
export function drawFlagGuest(p:Pen,show:Parade,id:Writer,e:Edition,t:number,contrast:boolean) {
  const u=ease(t/3.4), beat=Math.abs(Math.sin(t*Math.PI*1.5));
  const guest=(x:number,y:number,s=3)=>token(p,id,e,x,y,s,t);
  shore(p,t);
  if(contrast) rect(p,0,0,256,144,'#0d1543b3');
  if(show==='sun'||show==='leaf') {
    if(show==='sun') {
      for(let y=0;y<=98;y++) for(const x of [46,128,210]) {
        const h=4+.18*y;
        rect(p,128+(x-128)*y/98-h,y,2*h,1,'#fffc8b95');
      }
      oval(p,128,0,24,20,gold);oval(p,128,0,18,16,cream);
      if(id==='rusty') {
        rect(p,0,66,256,28,'#3289b1');
        for(let n=0;n<12;n++) rect(p,n*24-15*u,71+(n*29%17),16,2,pool);
        const x=mix(34,197,u);
        guest(x,48+3*Math.sin(t*3));
        shine(p,x-11,38,5);
      } else {
        const x=mix(45,210,u);
        guest(x,66-Math.abs(Math.sin(2*Math.PI*u))*37);
        for(const dx of [-24,24]) shine(p,x+dx,66-18*beat);
      }
    } else {
      const beetle=id==='zig';
      for(const side of [-1,1]) {
        p.save();p.translate(128,0);p.scale(side,1);
        for(let i=0;i<9;i++) {
          const y=i%2?35:13;
          oval(p,20+15*i,y-25,22,24,ink);
          oval(p,20+15*i,y-28,20,22,i%2?'#409956':'#72c447');
          line(p,i*15+21,y-22,i*15+13,y-8,2,'#a7f15d');
        }
        p.restore();
      }
      const x=mix(37,152,u);
      if(beetle) {
        const y=63-8*Math.sin(t*4);
        guest(x+21,y);
        berry(p,x+21,y-26+(1-u)*(27-26*beat));
      } else {
        const y=79-24*ease((t-1.4)/2);
        guest(175,y);
        berry(p,mix(33,208,u),mix(58,44,u)-(1-u)*30*beat);
      }
    }
    for(const [i,which] of (['speck','zip','pearl'] as const).entries()) {
      const x=43+i*85+4*Math.sin(t*6), h=beat*(i===1?8:5);
      oval(p,x,136,24,4,'#c46746');
      crab(p,x,135-h,which,t,2,true);
    }
    return;
  }
  const x=61+Math.sin(t*Math.PI)*8, foot=132-8*beat;
  oval(p,x,135,38,5,'#c46746');
  if(show==='speck') {
    if(id==='zig') {
      const pos=(v:number)=>{
        const a=v*2.6*Math.PI,r=76-62*v;
        return [158-r*Math.cos(a),72+r*.8*Math.sin(a)];
      };
      for(let i=0;i<Math.floor(u*29);i++) {
        const [px,py]=pos(i/29);
        oval(p,px,py,4,4,cream);oval(p,px,py,3,3,ink);
      }
      const [px,py]=pos(u);
      p.save();p.translate(Math.round(px),Math.round(py));p.rotate(Math.PI*4*u);
      guest(0,0,2);p.restore();
    } else {
      const x=213-44*u,y=51+9*Math.sin(t*3);
      guest(x,y,4);
      for(let i=0;i<Math.floor(u*10);i++) {
        const cx=98+i*13,cy=119+5*(i%2);
        oval(p,cx,cy,5,5,ink);oval(p,cx,cy,3,3,cream);
      }
    }
  } else if(show==='zip') {
    for(let i=0;i<157;i++){
      const y=76+Math.abs((i+Math.round(t*13))%52-26)*.7;
      rect(p,78+i,y,2,11,ink);rect(p,78+i,y+2,2,7,'#e94287');rect(p,78+i,y+3,2,2,cream);
    }
    if(id==='flick') guest(mix(112,205,u),87-39*Math.sin(Math.PI*u)-38*u);
    else guest(164,51+4*Math.sin(t*4),4);
  } else if(e) {
    const a=ease((t-.6)/2.7);
    bubble(p,179,90-43*u,41);
    guest(mix(179,x,a),mix(80,foot-77,a)-31*Math.sin(Math.PI*a),2);
  } else {
    const y=94-24*u;
    bubble(p,172,y,Math.round(20+36*u));
    guest(172,y+12);
  }
  crab(p,x,foot,show,t,3,true);
}
