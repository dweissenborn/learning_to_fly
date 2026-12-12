import type { Encounter } from './encounter';

export const airfield: Encounter = {
  friend: 'Tuft the white rabbit',
  place: 'Hill Meadow',
  call: 'Can you keep up with Tuft?',
  episodes: [
    {
      title: 'The clover game',
      clue: 'Tuft hops through the clover by the red hangar. Long, short, short. Long, short, short. Captain Ada spots another long hop.',
      ask: 'Which hop comes next in the pattern?',
      options: ['A short hop', 'A long hop'],
      correct: 0,
      hint: 'Say the first three hops. What comes just after long?',
      why: 'Each set starts with one long hop and ends with two short hops.',
      task: 'Ada draws squares on the path. Start at 0. Hop 2 squares, then 1, then 1 more. Which square do you land on?',
      start: 0,
      hops: [2, 1, 1],
      choices: ['Hop with Ada', 'Hop with your fingers'],
      results: [
        'One big hop and two little ones. You and Ada land on 4. Tuft sits up as if to check!',
        'Your fingers land on 4. You stand them up like rabbit ears. Ada makes hers wiggle.',
      ],
    },
    {
      title: 'A pause in the game',
      clue: 'Two bees buzz past Tuft. Three little rabbits peek out of the clover. Tuft waits for them. Then all four hop off together.',
      ask: 'Who does “them” mean?',
      options: ['The two bees', 'The three little rabbits'],
      correct: 1,
      hint: 'Who can hop away with Tuft? Count how many go together.',
      why: 'Tuft and the three little rabbits make four. The bees flew past.',
      task: 'Start with Tuft’s 2 ears. Count 2 more for each little rabbit. How many ears do all 4 rabbits have?',
      start: 2,
      hops: [2, 2, 2],
      choices: ['Make an ear dance', 'Listen with the rabbits'],
      results: [
        'You and Ada each hold up both hands. Two fingers on each hand make 8 dancing ears!',
        'All 8 ears turn towards a rustle. You hear it too. A grasshopper springs out of the clover!',
      ],
    },
  ],
};
