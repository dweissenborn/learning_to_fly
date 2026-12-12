import type { Encounter } from './encounter';

export const cape: Encounter = {
  friend: 'Flick the red fox',
  place: 'Long Grass',
  call: 'What caught Flick’s eye?',
  episodes: [
    {
      title: 'A ribbon in the air',
      clue: 'The wind blows in from the sea. The long grass bends towards Cape Village. Flick watches Captain Ada hold up a ribbon.',
      ask: 'Which way will the wind blow the ribbon?',
      options: ['Out to sea', 'Towards Cape Village'],
      correct: 1,
      hint: 'Look at the grass. Which way does it bend?',
      why: 'The same wind pushes the grass and the ribbon towards the village.',
      task: 'Ada ties 2 bows on the kite’s ribbon tail, then 2 more. You add 2. How many bows now?',
      start: 2,
      hops: [2, 2],
      choices: ['Ask for a high climb', 'Ask for a low swoop'],
      results: [
        'Up goes the kite! The 6 bows look like tiny dots. Flick tips his nose to the sky.',
        'The kite swoops low. All 6 bows skim the grass. Flick’s ears turn as they swish past.',
      ],
    },
    {
      title: 'Now you see it',
      clue: 'Flick spots a dark diamond on the grass. It moves with the kite. A cloud hides the sun. The kite still flies, but the diamond is gone.',
      ask: 'What was the dark diamond?',
      options: ['The kite’s shadow', 'A second kite on the grass'],
      correct: 0,
      hint: 'Which one needs sunlight to show up on the grass?',
      why: 'The kite blocked the sunlight. When the cloud covered the sun, the shadow faded.',
      task: 'The sun comes back. The shadow starts at post 9 and slides 5 posts to the left. Which post is it by now?',
      start: 9,
      hops: [-5],
      choices: ['Catch it on your hat', 'Make a bird with your hands'],
      results: [
        'You hold out your hat at post 4. For a moment it has a dark diamond on top!',
        'At post 4 you flap your fingers like wings. Flick watches a shadow bird fly beside the kite.',
      ],
    },
  ],
};
