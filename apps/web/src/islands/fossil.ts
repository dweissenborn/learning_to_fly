import type { Encounter } from './encounter';

export const fossil: Encounter = {
  friend: 'Zig the lizard',
  place: 'The dig',
  call: 'What can Zig see from up there?',
  episodes: [
    {
      title: 'A tiny cliff',
      clue: 'From the top path, you spot a little green lizard. Zig peers down at the dig from a warm rock. A shell lies in a layer above a leaf. Dr. Bell says, “The lower layers here are older.”',
      ask: 'Which layer formed first?',
      options: ['The layer with the leaf', 'The layer with the shell'],
      correct: 0,
      hint: 'If the shell is above the leaf, which one is lower?',
      why: 'The leaf is below the shell. Its layer is older.',
      task: 'Dr. Bell numbers the layers from the bottom up. The leaf is in layer 2. The shell is 4 layers higher. Which layer holds the shell?',
      start: 2,
      hops: [4],
      choices: ['Build with clay', 'Build with paper'],
      results: [
        'You press six strips of clay into a tiny cliff. You stamp a shell curl into the top strip.',
        'You stack six strips of paper. A little flap in the top strip lifts to show a shell.',
      ],
    },
    {
      title: 'Click!',
      clue: 'You put your model down. Zig faces the dig. A beetle lands behind him. Click! Dr. Bell takes a photo. Then Zig turns to face the beetle.',
      ask: 'Which way was Zig facing in that photo?',
      options: ['Toward the beetle', 'Toward the dig'],
      correct: 1,
      hint: 'Did Zig turn before the click or after it?',
      why: 'Zig turned after the click. He still faced the dig when Dr. Bell took the photo.',
      task: 'The photos go from 1 to 9. Zig faces the beetle only in the last 2. Which photo shows him facing the dig for the last time?',
      start: 9,
      hops: [-2],
      choices: ['Add a paper Zig to the cliff', 'Act it out with Dr. Bell'],
      results: [
        'You cut Zig out of a copy of photo seven. Now a tiny green lizard peers down from your cliff.',
        'You pose like Zig in photo seven. Dr. Bell says, “Click!” You turn. Dr. Bell has made a beetle with two wiggly fingers!',
      ],
    },
  ],
};
