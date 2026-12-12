import type { Encounter } from './encounter';

export const rail: Encounter = {
  friend: 'Rusty the squirrel',
  place: 'Station Town',
  call: 'Find a lookout near Rusty’s oak!',
  episodes: [
    {
      title: 'Two ways around the bend',
      clue: 'Rusty curls his fluffy red tail over a branch. Below him, Mr. Haddad unfolds a map. The map key shows a boot beside a dotted line. Two wheels sit beside a solid line.',
      ask: 'Which line shows the path you can walk?',
      options: ['The solid line', 'The dotted line'],
      correct: 1,
      hint: 'Which symbol belongs on your foot? Find the line beside it.',
      why: 'The boot stands for walking. It sits beside the dotted line.',
      task: 'You stand at post 7 on the path. The lookout is 4 posts back toward 0. Which post is it?',
      start: 7,
      hops: [-4],
      choices: ['Try the round window', 'Try the long window'],
      results: [
        'At post three, the round window frames the station clock. It fits like a coin!',
        'The long window at post three shows the whole bend. A steam train puffs across the high bridge.',
      ],
    },
    {
      title: 'A tap on the bench',
      clue: 'At the lookout, Rusty twists the top off an acorn. He keeps the nut. Something drops onto the bench. It looks like a tiny brown cup.',
      ask: 'What landed on the bench?',
      options: ['The cap of the acorn', 'The nut Rusty was holding'],
      correct: 0,
      hint: 'Which part did Rusty keep?',
      why: 'Rusty kept the nut. The little cup was the top of the acorn.',
      task: 'You count 4 empty caps on the bench. Under a leaf you find 3 more. Then you spot 2 by your shoe. How many caps in all?',
      start: 4,
      hops: [3, 2],
      choices: ['Make a tiny train', 'Set out a tea party'],
      results: [
        'You line up nine empty caps on the bench. An ant climbs into the first one. All aboard!',
        'You set nine little cups around a leaf. A raindrop fills the first cup. Tea is ready!',
      ],
    },
  ],
};
