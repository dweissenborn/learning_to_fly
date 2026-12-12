export const stops = ['arch', 'tree', 'shell'] as const;
export type Stop = typeof stops[number];
export type Leg = 'song' | 'mist' | Stop;
export type Sign = 'boat' | 'whale' | 'bell' | 'arch' | 'flower' | 'fruit' | 'shell' | 'drum';
type Clue = {
  title: string; note: string; ask: string; signs: [Sign, Sign]; answer: Sign; hint: string; evidence: string;
  from: number; hops: number[]; course: string; arrival: string; result: string;
};
export const names: Record<Sign, string> = {
  boat: 'A boat', whale: 'A whale', bell: 'A bell', arch: 'An arch',
  flower: 'A flower', fruit: 'A fruit', shell: 'A shell', drum: 'A drum',
};
export const landmarks: Record<Stop, string> = { arch: 'Whale arch', tree: 'Bloom tree', shell: 'Shell house' };
export const chart: Record<Leg, Clue> = {
  song: {
    title: 'A song in the dark',
    note: 'The stars dip down to the sea. I hear a song. A tail flips up and a spout of mist hangs in the air.',
    ask: 'Who is singing?', signs: ['boat', 'whale'], answer: 'whale',
    hint: 'Look for two clues. Who has a tail and blows mist?',
    evidence: 'A whale blows mist. Fly low so the little whale can see you.',
    from: 2, hops: [3], course: 'Start at light 2. Go right 3 lights.',
    arrival: 'Meet Pip!', result: 'A little whale leaps up. “Mum is singing on the other side of the fog. Can you find her?”',
  },
  mist: {
    title: 'Through the fog',
    note: 'Pip calls out. A deep song rolls back. Under a big curve of rock, a patch of blue sea shines.',
    ask: 'Where can Pip swim through?', signs: ['arch', 'bell'], answer: 'arch',
    hint: 'Pip needs a gap under the rock. Which shape has a gap?',
    evidence: 'There is room under the arch. Guide Pip back to Mum.',
    from: 8, hops: [-2], course: 'Start at light 8. Go left 2 lights.',
    arrival: 'Whalesong Island', result: 'Pip swims under the arch. Mum is there! They sing together and three voices call back from the island.',
  },
  arch: {
    title: 'The dark bay',
    note: 'Otter waves. “Our sails are up. The tide is high. We need a light on top of the arch so we can find our way in.”',
    ask: 'Who needs the light?', signs: ['boat', 'whale'], answer: 'boat',
    hint: 'Otter says, “Our sails are up.” Which one has sails?',
    evidence: 'Boats use sails to catch the wind. Bring a lamp for the arch.',
    from: 1, hops: [2, 2], course: 'Start at light 1. Go right 2 lights. Then go right 2 more.',
    arrival: 'A path across the sea', result: 'A beam shines from the arch. A sail glows gold. The last little boat slips safely into the bay.',
  },
  tree: {
    title: 'The sleepy garden',
    note: 'A moth lands on your wing. “I need a bed with soft petals. In the morning the bees will wake me.”',
    ask: 'What will make a good bed?', signs: ['fruit', 'flower'], answer: 'flower',
    hint: 'Which one has petals? The moth wants to curl up inside them.',
    evidence: 'Petals make a soft bed. Carry the moth to the tree.',
    from: 10, hops: [-3], course: 'Start at light 10. The tree is 3 lights to the left. Where will you land?',
    arrival: 'A tree full of stars', result: 'The moth curls up in a flower. One by one, tiny lights bloom in the tree. More moths come to stay!',
  },
  shell: {
    title: 'The missing note',
    note: 'Puffin sings. “Our band has a drum. We need a clear, high sound to end our song. Pull the rope so it rings!”',
    ask: 'What should you play?', signs: ['bell', 'drum'], answer: 'bell',
    hint: 'The band already has a drum. What rings when you pull a rope?',
    evidence: 'The rope swings the bell. Fly out and back to ring it.',
    from: 4, hops: [4, -1], course: 'Start at light 4. Go right 4 lights. Come back left 1 light.',
    arrival: 'The moon sings too', result: 'The bell rings. Pip and Mum hum along. Even the moon seems to sing as its light ripples on the water.',
  },
};

export function routeOf({ from, hops }: Pick<Clue, 'from' | 'hops'>) {
  let light = from;
  const steps = [light];
  const model = ['Start at ' + from + '.'];
  const sums: string[] = [];
  for (const hop of hops) {
    const count = Array.from({ length: Math.abs(hop) }, () => light += Math.sign(hop));
    steps.push(...count);
    model.push((hop > 0 ? 'Right to ' : 'Left to ') + count.join(', ') + '.');
    sums.push((hop > 0 ? '+ ' : '− ') + Math.abs(hop));
  }
  return { target: light, steps, model: model.join(' '), sum: [from, ...sums, '=', light].join(' ') };
}
