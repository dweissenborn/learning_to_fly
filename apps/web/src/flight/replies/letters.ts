import type { SealAct } from '../sealSave';
import { sealAct } from '../sealStory';

export const writers = ['zig','flick','rusty','fern'] as const;
export type Writer = typeof writers[number];
export type Edition = 0 | 1;
export type Letter = {
  lines:string[]; read:string; choices:[string,string]; pick:Edition; clue:string;
  count:string; numbers:[number,number,number]; answer:number; unit:string; model:string;
  hint:string; prize:string; ending:string;
};
type Island = {
  name:string; port:string; island:string; game:string; act:Pick<SealAct,'crew'|'mark'>;
  preview:string; letters:[Letter,Letter];
};

// The audience sees the act. The note, fraction row, order of discovery and
// whether the moon was sent from Loop are never additional requirements.
export const islands: Record<Writer,Island> = {
  zig:{
    name:'Zig', port:'fossil', island:'Switchback Island', game:'Shell Sled',
    act:{crew:'seals',mark:'sun'}, preview:'My sled can go backwards too!',
    letters:[
      {
        lines:['That pup slid backwards!', 'My shell track goes down. My leaf track goes up.',
          'I’m at bend 7. Take me down 3 bends.'],
        read:'Which track goes the way Zig wants?', choices:['Leaf track','Shell track'], pick:1,
        clue:'The leaf track goes up. Zig asked to go down.',
        count:'At which bend will we stop?', numbers:[3,10,4], answer:4, unit:'Bend',
        model:'I start at 6. I go down 1 bend to 5.',
        hint:'Start on 7. Move down one number at a time. Count three moves.',
        prize:'Spiral shell', ending:'Zig slides through a curl of stone. A shell spins right into his lap!',
      },{
        lines:['A beetle waves from above.', 'Follow the leaves to go up. Shells lead down.',
          'Start at bend 4. Go up 2 bends.'],
        read:'Which track leads to the beetle?', choices:['Leaf track','Shell track'], pick:0,
        clue:'Shells lead down. The beetle is above Zig.',
        count:'At which bend is the beetle?', numbers:[6,5,2], answer:6, unit:'Bend',
        model:'I start at 2. I go up 3 bends to 3, 4, then 5.',
        hint:'Start on 4. Move up two numbers. Count the moves, not the start.',
        prize:'Leaf beetle', ending:'The beetle hops aboard. Now the sled has two drivers!',
      },
    ],
  },
  flick:{
    name:'Flick', port:'cape', island:'Kitefin Island', game:'Fish Kite',
    act:{crew:'seals',mark:'star'}, preview:'Skip made a fish fly. So can I!',
    letters:[
      {
        lines:['What a sneeze! I made a fish kite.', 'Spots go on its fins. Stripes go on its tail.',
          'The kite’s tail needs 6 bows. I tied 2.'],
        read:'Which bows go on the tail?', choices:['Striped bows','Spotted bows'], pick:0,
        clue:'Spots go on the fins. Check what goes on the tail.',
        count:'How many more bows do we need?', numbers:[6,4,2], answer:4, unit:'bows',
        model:'I need 4 bows. I tied 1. That leaves 3 empty loops.',
        hint:'There are 6 loops. Two are full. Count only the empty loops.',
        prize:'Leaping fish', ending:'The striped tail lifts the kite. A real fish leaps up to meet it!',
      },{
        lines:['Let’s swap patterns!', 'Stripes go on the fins. Spots go on the tail.',
          'The kite’s tail needs 7 bows. I tied 4.'],
        read:'Which bows go on the tail this time?', choices:['Striped bows','Spotted bows'], pick:1,
        clue:'The stripes moved to the fins. What pattern moved to the tail?',
        count:'How many more bows do we need?', numbers:[4,7,3], answer:3, unit:'bows',
        model:'I need 5 bows. I tied 3. That leaves 2 empty loops.',
        hint:'Four loops already have bows. Count the empty ones up to 7.',
        prize:'Spotted ray', ending:'A dancing tail of spots! A spotted ray swims in the kite’s shadow.',
      },
    ],
  },
  rusty:{
    name:'Rusty', port:'rail', island:'Acorn Island', game:'Acorn Express',
    act:{crew:'gulls',mark:'sun'}, preview:'I made tiny nests on wheels!',
    letters:[
      {
        lines:['My nests are train cars!', 'My bridge goes over the river. My tunnel goes under it. Six ants want to see a boat below.',
          'Each car seats 2 ants. Fill every seat.'],
        read:'Where can the ants see the boat?', choices:['Tunnel','Bridge'], pick:1,
        clue:'The tunnel runs under the river. The ants want to go over it.',
        count:'How many cars take all 6 ants?', numbers:[2,3,6], answer:3, unit:'cars',
        model:'Four ants need seats. I put 2 in each car. I fill 2 cars.',
        hint:'Put 2 ants in each car. Count the full cars.',
        prize:'River boat', ending:'A tiny boat passes under the bridge. Six ants wave from the train!',
      },{
        lines:['My tunnel goes under the river. My bridge goes over it.', 'Eight ants want to see the roots under the river.',
          'Each car seats 2 ants. Fill every seat.'],
        read:'Which way leads to the roots?', choices:['Tunnel','Bridge'], pick:0,
        clue:'A bridge goes over the river. The roots are under it.',
        count:'How many cars take all 8 ants?', numbers:[4,2,8], answer:4, unit:'cars',
        model:'Four ants need seats. I put 2 in each car. I fill 2 cars.',
        hint:'Make pairs of ants. How many pairs are there in 8?',
        prize:'Waving worm', ending:'A worm peeks out from the roots. It waves the train through!',
      },
    ],
  },
  fern:{
    name:'Fern', port:'star', island:'Wingbeat Island', game:'Star Chimes',
    act:{crew:'gulls',mark:'star'}, preview:'Can wings make a heart in the sky?',
    letters:[
      {
        lines:['The gulls made a heart!', 'My wing covers 4 of the 9 stars.',
          'Link the stars that still shine.'],
        read:'Which stars does Fern want?', choices:['Shining stars','Covered stars'], pick:0,
        clue:'The wing hides some stars. Fern wants the ones you can see shine.',
        count:'How many stars still shine?', numbers:[4,9,5], answer:5, unit:'stars',
        model:'I cover 2 of 5 stars. I can still see 3.',
        hint:'Start with all 9. Cover 4. Count the stars outside the wing.',
        prize:'Sky heart', ending:'A heart rings like a bell. Fern’s little owlets echo each note!',
      },{
        lines:['There’s a crown under my wing.', 'Five of the 8 stars still shine.',
          'Find the ones I covered.'],
        read:'Which stars does Fern want now?', choices:['Shining stars','Covered stars'], pick:1,
        clue:'Shining stars are outside the wing. The crown is under it.',
        count:'How many stars did Fern cover?', numbers:[5,3,8], answer:3, unit:'stars',
        model:'I see 4 of 6 stars. That means 2 are hidden.',
        hint:'Eight stars in all. Five shine. Count the covered places.',
        prize:'Moon crown', ending:'The crown fits the moon! Three little owls bow to their queen.',
      },
    ],
  },
};
export const invited = ({crew,mark}:Pick<SealAct,'crew'|'mark'>):Writer =>
  crew==='seals' ? mark==='sun'?'zig':'flick' : mark==='sun'?'rusty':'fern';
export function showName(id:Writer) {
  const {crew,mark}=islands[id].act;
  return sealAct(crew,mark).title;
}
export function quantity(l:Letter,n:number) {
  return l.unit==='Bend' ? 'Bend '+n : n+' '+l.unit;
}

export function feedback(id:Writer,e:Edition,n:number|undefined) {
  const l=islands[id].letters[e];
  if(n===undefined) return l.hint;
  switch(id) {
    case 'zig': {
      const from=e?4:7;
      if ((n>from)!==!!e) return 'That goes '+(e?'down':'up')+'. '+l.hint;
      const steps=Math.abs(from-n);
      return 'That would take '+steps+(steps===1?' bend. ':' bends. ')+l.hint;
    }
    case 'flick': return (n===(e?7:6)?'That counts every loop.':'Those bows are already tied.')+' Count just the empty loops.';
    case 'rusty': return n+' cars have '+(n*2)+' seats. '+(n<l.answer?'Some ants are waiting.':'Some seats are empty.');
    case 'fern': return (n===(e?8:9)?'That counts every star.':e?'Those stars are shining.':'Those stars are covered.')+
      (e?' Count the places under the wing.':' Count the stars that still shine.');
  }
}
