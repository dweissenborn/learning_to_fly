import { type Pen, rect, sprite } from '../../arcade/pixels';
import type { Edition, Writer } from './letters';

const gems = { k:'#251b43', w:'#fff9df', c:'#bcf5eb', l:'#ceff69', g:'#54c753', d:'#0c7375', b:'#3177cb',
  a:'#713e9d', v:'#aa73e9', r:'#c02c52', f:'#ff6558', p:'#ffacaf', o:'#ff8a38', y:'#ffce41', h:'#ffeb7f' };
const pictures:Record<Writer,[string[],string[]]>={
  zig:[[
    '.....kkkkkk.....','...kkwpppppkk...','..kpwwffffffpk..','.kpffrrpprrffpk.',
    '.kpfrrpkpkprffk.','kpfrpkpwwppkrfpk','kprpkpffffppkrfk','kfrpkpfrkffpkrfk',
    'kfrpkpffkkppkrfk','kffrpkppppkkrrfk','.kffrkkkkkrrrfk.','.kffrrrrrrrrffk.',
    '..kffpfffffffpk.','...kkwpppppkk...','.....kkkkkk.....',
  ],[
    '....k....k......','.....k..k.......','.....kkkkk......','....kdkckdk.....',
    '...kkcdddk..k...','..kllkgklgkk....','..klckgklggk....','.klggkgkggdgk...',
    '.kggdkgkdgggk...','.kgdgkgkggdgk...','..kgdkdkgdgk....','..kkgkdkgdkk....',
    '.k..kkdkk...k...','.....kkk........','....k...k.......',
  ]],
  flick:[[
    '......kk........','......kfk.......','.....kfofkkkk...','...kkkffoyyyyk..',
    'kkkyffywwyoyyyk.','kypkyfywwyoykwk.','kffokffyyfoykkok','.koykffyyfoyoyyk',
    'kffokffyyfoykkok','kypkyfywwyoyyyk.','kkkyffywwyyyyk..','...kkkffofkkk...',
    '.....kffkk......','......kk........',
  ],[
    '.....kkkk.......','....kvwvvkk.....','...kvvvaaavkk...','..kvaavvaawvvk..',
    '..kvvaaaaavvvk..','.kawvaaavaaaak..','kavaaavavakvvak.','kaavvavaaavkwvak',
    '.kkkkavvvaaavvak','.....kaccvaaaakk','......kawccakk..','......kvaakk....',
    '.....kakk.......','....ka..........','...kk...........',
  ]],
  rusty:[[
    '.......kk.......','......kwkk......','.....kwwkyk.....','....kwcckyyk....',
    '...kwwcckoyyk...','..kwwwcckyoyyk..','.kwwccwckyyoyyk.','.kkkkkkkkkkkkkk.',
    '.......kk.......','kkkkkkkkkkkkkkkk','kfffffwfffffwffk','.krfffrfffrffrk.',
    '..krrrrrrrrrrk..','...kkkkkkkkkk...','..cccc...cccc...',
  ],[
    '..........kkkk..','.........kpwppk.','.........kpfkkk.','.........kpffpk.',
    '..........kffk..','....kkk...kook..','...kypykk.kffk..','..kpffypokkrrk..',
    '..kfoorrfookk...','.kfokkkkfork....','.krk....kkk.....','kfpkk...........',
    'krfok...........','.kkk............',
  ]],
  fern:[[
    '..kkkk....kkkk..','.kpwwpk..kpffpk.','kpwwffpkkpffffpk','kwpffffppffffffk',
    'kpfffffffffffffk','kffffffyffffffrk','kffffyyyyfffffrk','.kfffffyfffffrk.',
    '..kffffffffffrk.','...kfffffffrkk..','....kfffffrk....','.....kfffrk.....',
    '......kfrk......','.......kk.......',
  ],[
    '.......kk.......','......kyyk......','kk....kwwk....kk','kyk..kyhhyk..kyk',
    'kwykkhyhhoykkywk','kyhhyyhoooyyhoyk','.kyhyyyoooyyyok.','.kyyyyoaaoyyyok.',
    '.kyyyoavvaoyook.','..kyyyoaaoyook..','..kooyyyyyoook..','..kkkkkkkkkkkk..',
    '..kwwyyyyyyook..','..kyyfyyyyfyok..','..kkkkkkkkkkkk..',
  ]],
};

export function token(p:Pen,id:Writer,e:Edition,x:number,y:number,size=1,t=0) {
  const art=pictures[id][e];
  p.save();
  p.translate(Math.round(x),Math.round(y)); p.scale(size,size);
  sprite(p,-8,-7,art,gems);
  if (id==='zig' && e && Math.sin(t*9)>.1) {
    for(const side of [-1,1]) {
      rect(p,side*6-2,-5,3,5,gems.c); rect(p,side*5-2,-2,3,3,gems.w);
    }
  }
  if (id==='flick' && !e && Math.sin(t*9)>.1) rect(p,2,2,2,2,gems.o);
  if (id==='flick' && e) rect(p,3,-1,2,2,gems.k);
  if (id==='rusty' && e) {
    rect(p,3,-5,2,2,gems.k);
    rect(p,4,-6,1,1,gems.w);
    rect(p,4,-3,2,1,gems.r);
  }
  if (id==='fern' && Math.cos(t*4)>.3) {
    rect(p,-5,-4,5,1,gems.w); rect(p,-3,-6,1,5,gems.w);
  }
  p.restore();
}
