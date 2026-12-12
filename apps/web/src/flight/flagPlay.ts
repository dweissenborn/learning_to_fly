export const places = ['sunLeft','sunRight','leafLeft','leafRight','speck','zip','pearl'] as const;
export type Place = typeof places[number];
export const labels: Record<Place,string> = {
  sunLeft:'Sun raft, left end', sunRight:'Sun raft, right end',
  leafLeft:'Leaf raft, left end', leafRight:'Leaf raft, right end',
  speck:'Speck the crab', zip:'Zip the crab', pearl:'Pearl the crab',
};
export type FlagTrail = {
  step: 'letter' | 'flags' | 'parade'; flags: Place[]; train?: boolean; count?: boolean;
};

const bothRafts = places.slice(0,4), crabs = places.slice(4);
export type Parade = 'speck' | 'zip' | 'pearl' | 'sun' | 'leaf';
type Scene = { title: string; flags: Place[]; result: string };
export const parades: Record<Parade,Scene> = {
  speck: { title:'Speck’s steps', flags:[...bothRafts,'speck'],
    result:'Two rafts part. Speck dances sideways. Each step leaves a dot!' },
  zip: { title:'Zip’s ribbon', flags:[...bothRafts,'zip'],
    result:'Two rafts part. Zip spins a ribbon into a zigzag!' },
  pearl: { title:'Pearl’s bubble', flags:[...bothRafts,'pearl'],
    result:'Two rafts part. Pearl blows a bubble with a rainbow inside!' },
  sun: { title:'Sun parade', flags:['sunLeft','sunRight',...crabs],
    result:'The Sun raft leads three dancing crabs. A sunbeam lights up each claw!' },
  leaf: { title:'Leaf parade', flags:['leafLeft','leafRight',...crabs],
    result:'The Leaf raft leads three dancing crabs. A berry bounces to the beat!' },
};
const leaders = Object.keys(parades) as Parade[];

// The same five flags remain in play. Order never affects who can sail.
export function parade(flags: Place[]) {
  return flags.length === 5 ? leaders.find(id => parades[id].flags.every(f => flags.includes(f))) : undefined;
}
export function changeFlag(at: FlagTrail, place: Place): FlagTrail {
  if (at.step !== 'flags') return at;
  if (at.flags.includes(place)) return { step:'flags', flags:at.flags.filter(f => f !== place) };
  if (at.flags.length === 5) return at;
  const flags = [...at.flags,place];
  return parade(flags) ? { step:'parade', flags } : { step:'flags', flags };
}
export function flagHint(flags: Place[]) {
  const pair = (a: Place,b: Place) => Number(flags.includes(a)) + Number(flags.includes(b));
  const sun = pair('sunLeft','sunRight'), leaf = pair('leafLeft','leafRight');
  if (flags.length === 5) {
    if (sun === 1 && leaf === 1) return 'Each raft has one. Move a flag to the other raft.';
    if (sun === 1 || leaf === 1)
      return 'Move a flag between the ' + (sun === 1 ? 'Sun' : 'Leaf') + ' raft and a crab.';
    return 'Tap a flag to take it back. Pick a new spot.';
  }
  if (sun + leaf === 4) return 'Both rafts are ready. Who needs one flag?';
  if (sun === 1 && leaf === 1) return 'Each raft has a bare end. What goes there?';
  if (sun === 1 || leaf === 1) return 'One end is bare. What goes there?';
  return 'Tap a plus to add. Tap a flag to take it back.';
}

export const request = {
  pool: 'The tide pool left a ring of salt.',
  ticket: 'A ticket punch made a square hole.',
  ask: 'Which flap did the pool mark?',
  train: 'The dawn train! Which mark did the water leave?',
  raft: 'Each raft needs two flags. One at each end.',
  crab: 'Each crab needs one flag to dance.',
  task: 'Use all five flags. Who will join the parade?',
  example: 'Five flags. Two on a raft. Three left.',
};
export function groups(id: Parade) {
  const pair = id !== 'sun' && id !== 'leaf';
  return pair ? { written:'2 + 2 + 1 = 5', spoken:'Two plus two plus one equals five.' }
    : { written:'2 + 1 + 1 + 1 = 5', spoken:'Two plus one plus one plus one equals five.' };
}
