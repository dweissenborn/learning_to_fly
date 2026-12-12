export type Shore = 'reeds' | 'cave';
export const shores = {
  reeds: { name: 'Reed band', pad: 5 },
  cave: { name: 'Echo cave', pad: 7 },
} as const;

export type Boat = { sail: 'leaf' | 'cloth'; charm: 'shell' | 'feather' };
const leafShell: Boat = { sail: 'leaf', charm: 'shell' };
const leafFeather: Boat = { sail: 'leaf', charm: 'feather' };
const clothShell: Boat = { sail: 'cloth', charm: 'shell' };
const clothFeather: Boat = { sail: 'cloth', charm: 'feather' };

export function boatName(boat: Boat) {
  return (boat.sail === 'leaf' ? 'Leaf' : 'Cloth') + ' sail, ' + boat.charm;
}

type Clue = { from: string; text: string; detail: keyof Boat };
export type LetterId = 'map' | 'reed' | 'echo' | 'duet';
export type Letter = {
  title: string; intro: string; clues: [Clue, Clue]; boats: [Boat, Boat, Boat];
  answer: 0 | 1 | 2; hint: string; evidence: string;
  from: number; ask: string; results: Record<Shore, string>;
};

// Each clue fits two boats. Only one fits both. Either shore can take the reply.
export const rippleLetters: Record<LetterId, Letter> = {
  map: {
    title: 'The pond that wrote back',
    intro: 'Pip the whale sings. A frog sings back! Which boat has the frog’s map?',
    clues: [
      { from: 'Pip', detail: 'sail', text: 'The sail is a leaf.' },
      { from: 'Skip the seal', detail: 'charm', text: 'A shell hangs at the front.' },
    ],
    boats: [leafFeather, clothShell, leafShell],
    answer: 2,
    hint: 'Find the two leaf sails. Which boat has a shell too?',
    evidence: 'A leaf sail and a shell! The map leads to Dot the frog.',
    from: 3,
    ask: 'Where can the frog sing to Pip?',
    results: {
      reeds: 'Plink! Dot taps a reed. Two little frogs pop up to play along.',
      cave: 'Dot calls “Pip!” The echo calls “Pip!” A ring spreads across the pond.',
    },
  },
  reed: {
    title: 'A drum for the band',
    intro: 'The reed band needs a drum. Which boat brings Dot a stick to try?',
    clues: [
      { from: 'Tuft the white rabbit', detail: 'sail', text: 'I made the sail from an old shirt.' },
      { from: 'Puffin', detail: 'charm', text: 'I tied a feather to the front.' },
    ],
    boats: [clothFeather, clothShell, leafFeather],
    answer: 0,
    hint: 'Tuft’s shirt is cloth. Which cloth sail goes with a feather?',
    evidence: 'Tuft used cloth from a shirt. Puffin’s feather hangs at the front.',
    from: 8,
    ask: 'Where should Dot tap the stick?',
    results: {
      reeds: 'Dot taps a log. Thump, thump! The frogs kick up their feet.',
      cave: 'Dot taps a stone. The cave booms like a drum. Two small stones jiggle.',
    },
  },
  echo: {
    title: 'A light with wings',
    intro: 'A tiny light flies out of Echo cave. Which boat has a note from the light?',
    clues: [
      { from: 'Milo the sea otter', detail: 'charm', text: 'A feather waves at the front.' },
      { from: 'Moth', detail: 'sail', text: 'The sail grew on a tree.' },
    ],
    boats: [leafShell, leafFeather, clothFeather],
    answer: 1,
    hint: 'A leaf grows on a tree. Look for a feather too.',
    evidence: 'A leaf grew on the tree. The feather points to the note. A firefly signed it!',
    from: 2,
    ask: 'More fireflies come to play. Where should Dot lead them?',
    results: {
      reeds: 'Dot taps a reed. Tiny lights climb the stems, right up to the tips.',
      cave: 'The fireflies make a star in the cave. Its twin shines in the pond!',
    },
  },
  duet: {
    title: 'A song for Pip',
    intro: 'Pip sends a box that can save a song. Which boat has the box?',
    clues: [
      { from: 'Speck the crab', detail: 'charm', text: 'I hung a shell at the front.' },
      { from: 'Pip', detail: 'sail', text: 'I made the sail from an old cloth flag.' },
    ],
    boats: [leafShell, clothFeather, clothShell],
    answer: 2,
    hint: 'The flag was made of cloth. Find the shell on the same boat.',
    evidence: 'A shell hangs in front of the cloth sail. Dot finds the sound box!',
    from: 6,
    ask: 'Where should Dot record a song for Pip?',
    results: {
      reeds: 'The band plays into the box. The boat sails to Pip. Up goes a spout!',
      cave: 'The box holds Dot’s song and the echo. Pip waves a tail at the boat!',
    },
  },
};
