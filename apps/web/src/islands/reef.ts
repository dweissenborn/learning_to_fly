import type { Encounter } from './encounter';

export const reef: Encounter = {
  friend: 'Speck the crab',
  place: 'The tide pools',
  call: 'What did Speck leave behind?',
  episodes: [
    {
      title: 'Two tiny trails',
      clue: 'A snail slides past Mari. It leaves a smooth line in the wet sand. Speck runs sideways. Each little foot leaves a dot.',
      ask: 'Which trail did Speck make?',
      options: ['A row of dots', 'A smooth line'],
      correct: 0,
      hint: 'Read what each foot leaves in the sand.',
      why: 'Each step made a dot. The smooth line came from the snail.',
      task: 'You copy 3 dots onto a card. Mari adds 4 more. How many dots are on the card?',
      start: 3,
      hops: [4],
      choices: ['Join the dots', 'Tap each dot'],
      results: [
        'Your pencil joins all seven dots. The line curls like a wave. Mari draws a tiny boat on top.',
        'You tap seven beats on the card. Mari taps them back on her straw hat.',
      ],
    },
    {
      title: 'A flash of orange',
      clue: 'You set the card down. Speck ducks under a rock. One orange bit sticks out. It opens and shuts like a pair of scissors.',
      ask: 'Which part of Speck can you see?',
      options: ['A foot', 'A claw'],
      correct: 1,
      hint: 'Which part can open wide and then pinch shut?',
      why: 'A claw has two tips that open and shut.',
      task: 'Speck comes out. Now you see 8 crabs. 3 hide under the rock. How many can you still see?',
      start: 8,
      hops: [-3],
      choices: ['Copy the claws', 'Copy the feet'],
      results: [
        'Five crabs lift their claws. You open and shut your fingers. Mari joins in with both hands!',
        'Five crabs run sideways. You and Mari step sideways on the sand and leave two new trails.',
      ],
    },
  ],
};
