import type { Encounter } from './encounter';

export const star: Encounter = {
  friend: 'Fern the barn owl',
  place: 'Pine Slope',
  call: 'Did you spot Fern too?',
  episodes: [
    {
      title: 'A quiet visitor',
      clue: 'Dr. Amal looks down at her map. You watch Fern glide from the gate to a pine. Then Dr. Amal looks up. “I see Fern on that branch!”',
      ask: 'What did you see that Dr. Amal missed?',
      options: ['Fern on the branch', 'Fern flying from the gate'],
      correct: 1,
      hint: 'Where was Dr. Amal looking while Fern flew?',
      why: 'Dr. Amal was reading her map during the flight. When she looked up, Fern had landed.',
      task: 'The map shows the gate at lamp 2. Count up 3 lamps to the bend. Go up 1 more to the pine. Which lamp is by the pine?',
      start: 2,
      hops: [3, 1],
      choices: ['Draw the flight path', 'Fly a paper owl'],
      results: [
        'Your gold pencil leaves a trail from lamp 2 to lamp 6. Dr. Amal adds a tiny feather at the bend.',
        'You fold a scrap of paper into an owl. It glides over the map and lands on lamp 6.',
      ],
    },
    {
      title: 'The blinking star',
      clue: 'A star shines just above Fern. She lifts a wing. The star goes dark. She folds her wing. The star is back! It happens twice.',
      ask: 'What keeps hiding the star?',
      options: ['Fern’s wing', 'A passing cloud'],
      correct: 0,
      hint: 'What moves each time the star comes back?',
      why: 'Each time Fern folded her wing, you could see the star again.',
      task: 'You count 9 stars between the branches. Fern spreads both wings and hides 4 stars. How many can you still see?',
      start: 9,
      hops: [-4],
      choices: ['Try the trick', 'Draw a star crown'],
      results: [
        'You hold up your hand to hide all five stars. You lower it. Five lights blink back at you!',
        'On the back of the map, you draw Fern with five stars above her head. The queen of Pine Slope!',
      ],
    },
  ],
};
