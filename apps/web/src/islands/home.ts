import type { Encounter } from './encounter';

export const home: Encounter = {
  friend: 'Milo the sea otter',
  place: 'Harbor Town',
  call: 'Come say hi to Milo!',
  episodes: [
    {
      title: 'Hello, Milo!',
      clue: 'You sit on the dock. A gull has a stick. Milo floats by. He has a shell.',
      ask: 'What does Milo have?',
      options: ['A shell', 'A stick'],
      correct: 0,
      hint: 'Who floats by? That’s who “he” means.',
      why: 'Milo has the shell. The gull has the stick.',
      task: 'Milo taps the shell 2 times. He taps it 1 more time. How many taps in all?',
      start: 2,
      hops: [1],
      choices: ['Tap back', 'Wave hello'],
      results: [
        'You tap the wood three times. The dock sounds like a drum!',
        'You give three little waves. Milo lifts a wet paw.',
      ],
    },
    {
      title: 'A quick dip',
      clue: 'Milo dives. A blue boat is by the dock. A red boat is by the rocks. Milo pops up by the red boat.',
      ask: 'Where is Milo now?',
      options: ['By the dock', 'By the rocks'],
      correct: 1,
      hint: 'Find the red boat. What is it next to?',
      why: 'The red boat is by the rocks. Milo is there too.',
      task: 'You see 6 fish by Milo. 2 swim away. How many fish stay?',
      start: 6,
      hops: [-2],
      choices: ['Play with your fingers', 'Tell a joke'],
      results: [
        'You wiggle four fingers like fish. Your thumb pops up. It’s Milo!',
        'Why did the four fish beat the boat in a race? The boat was tied up!',
      ],
    },
  ],
};
