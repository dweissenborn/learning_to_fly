import type { Encounter } from './encounter';

export const australia: Encounter = {
  friend: 'Gumnut the koala',
  place: 'Bluegum Koala Sanctuary',
  call: 'Who just landed by Gumnut’s ear?',
  episodes: [
    {
      title: 'A flash of blue',
      clue: 'Gumnut sleeps in a gum tree. Two blue wings fold beside his ear. Ranger Tess spots a tiny beak.',
      ask: 'Who is beside Gumnut?',
      options: ['A bird', 'A butterfly'],
      correct: 0,
      hint: 'Both have wings. Which one has a beak?',
      why: 'The beak tells us it is a bird.',
      task: 'Tess takes 4 photos of the bird. You take 3 more. How many photos do you have together?',
      start: 4,
      hops: [3],
      choices: ['Play the photos forwards', 'Play the photos backwards'],
      results: [
        'You tap from 1 to 7. The bird hops up the tree, right over Gumnut’s ear!',
        'You tap from 7 to 1. The bird seems to hop backwards down the tree!',
      ],
    },
    {
      title: 'A closer look',
      clue: 'Tess zooms in on photo 7. The bird sits in a cup of twigs. It is tucking soft grass around the inside.',
      ask: 'What is the bird making?',
      options: ['A pile of food', 'A nest'],
      correct: 1,
      hint: 'Think about the shape. Why would the bird sit inside it?',
      why: 'The cup of twigs is a nest. The grass makes it soft inside.',
      task: 'The bird brings 8 blades of grass. The wind blows 3 away. The bird fetches 1 more. How many now?',
      start: 8,
      hops: [-3, 1],
      choices: ['Draw the nest with Tess', 'Watch from the path'],
      results: [
        'You draw 6 green lines in the nest. Tess draws a blue tail poking out.',
        'The bird tucks all 6 blades into the nest. Two sleepy heads now rest in one tree!',
      ],
    },
  ],
};
