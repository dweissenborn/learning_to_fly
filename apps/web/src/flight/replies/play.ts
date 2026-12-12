import { islands, type Edition, type Writer } from './letters';

// No clocks in a saved game. Each move is complete before its picture moves.
// The little games share arrows, tap targets, speech, free hints and a
// return path, but the player does something different in each one.
export type Sled = { kind:'zig'; path:number[] };
export type Kite = { kind:'flick'; at:number; caught:number[] };
export type Train = { kind:'rusty'; rails:number[]; ride:boolean };
export type Sky = { kind:'fern'; lights:boolean[] };
export type Board = Sled | Kite | Train | Sky;

export const bows = [[14,3,19,33],[16,18,30]];
export const winds = [
  ['.....#.','..#....','...#...','.#..#..','.......'],
  ['.......','..#.#..','.#...#.','...#...','...#...'],
];
export const directions = ['Up','Right','Down','Left'];
export const delta = [-7,1,7,-1];
export const connections = ['up and right','right and down','down and left','left and up'];
export const solution = [[3,1,2,0],[2,0,3,1]];
export const sledStart = [7,4];
export function start(id:Writer,e:Edition):Board {
  switch(id) {
    case 'zig': return {kind:id,path:[]};
    case 'flick': return {kind:id,at:e?6:28,caught:[]};
    case 'rusty': return {kind:id,rails:e?[0,3,2,3]:[2,0,2,3],ride:false};
    case 'fern': return {kind:id,lights:e?[false,true,false]:[false,true,false,true,false]};
  }
}

export const gates = (e:Edition) => Math.abs(islands.zig.letters[e].answer-sledStart[e])*3;
export const bend = (path:number[],e:Edition) => sledStart[e]+(e?1:-1)*Math.floor(path.length/3);
export const high = (n:number,e:Edition) => !![1,0,0,1,0,1,1,0,1][(n+e*4)%9];
export const finds = (path:number[],e:Edition) => path.filter((lane,i)=>lane===Number(high(i,e))).length;
export const gap = (rails:number[],e:Edition) => rails.findIndex((value,i)=>value!==solution[e][i]);
export function complete(b:Board,e:Edition) {
  switch(b.kind) {
    case 'zig': return b.path.length===gates(e);
    case 'flick': return b.caught.length===bows[e].length;
    case 'rusty': return b.ride && gap(b.rails,e)===-1;
    case 'fern': return b.lights.every(Boolean);
  }
}

// Each gust travels in a straight line to the next break. Bows anywhere
// along its length count, even when the fish comes to rest beyond the bow.
export function glide(at:number,dir:number,e:Edition) {
  const path:number[]=[];
  for(let i=at+delta[dir]; i>=0 && i<35; i+=delta[dir]) {
    if ((dir===1 && i%7===0) || (dir===3 && i%7===6) || winds[e][Math.floor(i/7)][i%7]==='#') break;
    path.push(i);
  }
  return path;
}
function nextBreeze(b:Kite,e:Edition) {
  const seen=new Set([b.at]);
  const queue=[{at:b.at,first:-1}];
  for (const {at,first} of queue) for(let i=0;i<4;i++) {
    const path=glide(at,i,e);
    if (!path.length) continue;
    const end=path[path.length-1], dir=first<0?i:first;
    if (path.some(n=>bows[e].includes(n) && !b.caught.includes(n))) return dir;
    if (!seen.has(end)) {seen.add(end); queue.push({at:end,first:dir});}
  }
  return -1;
}
export function hintMove(b:Board,e:Edition):number {
  switch(b.kind) {
    case 'zig': return Number(high(b.path.length,e));
    case 'flick': return nextBreeze(b,e);
    case 'rusty': { const n=gap(b.rails,e); return n<0?4:n; }
    // In either direction the outside light has just one switch. Fix it
    // first, then work in order, so no later switch can undo an earlier one.
    case 'fern': return e ? b.lights.lastIndexOf(false) : b.lights.indexOf(false);
  }
}
export function play(b:Board,e:Edition,n:number):Board {
  if (complete(b,e) || !Number.isInteger(n) || n<0) return b;
  switch(b.kind) {
    case 'zig': return n>1?b:{...b,path:[...b.path,n]};
    case 'flick': {
      if (n>3) return b;
      const path=glide(b.at,n,e);
      if (!path.length) return b;
      const caught=[...b.caught,...path.filter(i=>bows[e].includes(i) && !b.caught.includes(i))];
      return {...b,at:path[path.length-1],caught};
    }
    case 'rusty':
      if (n>4) return b;
      return n===4 ? {...b,ride:true} : {...b,ride:false,rails:b.rails.map((v,i)=>i===n?(v+1)%4:v)};
    case 'fern': return n>=b.lights.length?b:{...b,lights:b.lights.map((v,i)=>i===n || i===n+(e?-1:1) ? !v:v)};
  }
}

export function controls(b:Board) {
  switch(b.kind) {
    case 'zig': return ['Slide low','Jump high'];
    case 'flick': return directions;
    case 'rusty': return [...b.rails.map((_,i)=>'Turn '+(i+1)),'All aboard'];
    case 'fern': return b.lights.map((_,i)=>'Bell '+(i+1));
  }
}
export function describe(b:Board,e:Edition) {
  const h=hintMove(b,e);
  switch(b.kind) {
    case 'zig': {
      const prize=e?'leaf':'shell', n=finds(b.path,e);
      return {
        ask:'Choose a rail. Three forks make a bend.',
        status:'Bend '+bend(b.path,e)+' → '+islands.zig.letters[e].answer+' · '+n+' '+(n===1?prize:e?'leaves':'shells'),
        detail:'The next '+prize+' is '+(h?'high.':'low.'),
        hint:'Try '+(h?'Jump high':'Slide low')+' to catch the '+prize+'. Both rails go on.',
      };
    }
    case 'flick': {
      const word=e?'spotted':'striped';
      return {
        ask:'Blow from wall to wall. Catch the '+word+' bows.',
        status:'Bows on the tail · '+((e?4:2)+b.caught.length)+' of '+(e?7:6),
        detail:'Row '+(Math.floor(b.at/7)+1)+', column '+(b.at%7+1)+'. Open ways. '+
          directions.filter((_,i)=>glide(b.at,i,e).length).join(', ')+'.',
        hint:'Blow '+directions[h]?.toLowerCase()+(glide(b.at,h,e).some(n=>bows[e].includes(n) && !b.caught.includes(n))
          ? ' to catch the next '+word+' bow.' : ' first. Then look for a turn.'),
      };
    }
    case 'rusty': {
      const n=gap(b.rails,e);
      return {
        ask:'Join the rails. Then tap All aboard.',
        status:islands.rusty.letters[e].answer+' cars · '+(e?'8 ants':'6 ants'),
        detail:n<0?'The rails meet!':(b.ride?'The train stopped. ':'')+'Check bend '+(n+1)+'.',
        hint:n<0?'Tap All aboard to take the ants across.':
          'Turn bend '+(n+1)+' until it points '+connections[solution[e][n]]+'.',
      };
    }
    case 'fern': {
      const side=e?'left':'right';
      return {
        ask:'Light every bell. A tap switches a bell and the next one to its '+side+'.',
        status:'Bells lit · '+b.lights.filter(Boolean).length+' of '+b.lights.length,
        detail:b.lights.map((v,i)=>(i+1)+(v?' on':' off')).join(', ')+'.',
        hint:'Tap bell '+(h+1)+'. Start on the '+(e?'right':'left')+' and work across.',
      };
    }
  }
}
