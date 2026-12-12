import type { Encounter } from './encounter';

export const gull: Encounter = {
  friend: 'Skip the seal',
  place: 'Seal Rocks',
  call: 'What did Skip just do?',
  episodes: [
    {
      title: 'Two flippers',
      clue: 'You watch from the hill with Ranger Jo. Skip lifts a flipper. In the still water below, an upside-down seal lifts one too. A ripple breaks its shape into strips.',
      ask: 'What did you see in the water?',
      options: ['A seal swimming on its back', 'Skip’s reflection'],
      correct: 1,
      hint: 'What happened to the shape when the water moved?',
      why: 'The still water was like a mirror. The ripple broke up the picture of Skip.',
      task: 'Skip is one of 3 seals on the rock. 2 more climb up. How many seals are on the rock now?',
      start: 3,
      hops: [2],
      choices: ['Sketch their faces', 'Sketch their reflections'],
      results: [
        'You draw five noses in a row. Just as you finish the last nose, Skip sneezes!',
        'Five seals hang upside down in your sketch. You give Skip wavy whiskers.',
      ],
    },
    {
      title: 'The little beach',
      clue: 'You look up from your sketch. Each wave reaches farther up the little beach. Soon the sea covers the last strip of sand.',
      ask: 'What is the tide doing?',
      options: ['Coming in', 'Going out'],
      correct: 0,
      hint: 'Is the sea covering more sand or less?',
      why: 'The water reached higher and covered more sand. The tide came in.',
      task: '5 seals rest on the rock. 2 slide into the sea. 1 climbs back up. How many are on the rock now?',
      start: 5,
      hops: [-2, 1],
      choices: ['Add a paper wave', 'Make a sliding seal'],
      results: [
        'You lift your paper wave. Below the four seals on the rock, a wet nose peeks out!',
        'You pull the paper tab. One seal slides off the rock. Four stay behind. Jo adds a splash in blue ink.',
      ],
    },
  ],
};
