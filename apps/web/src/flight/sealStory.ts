export type Crew = 'seals' | 'gulls';
export type Mark = 'sun' | 'star';
export type NoteId = 'seals' | 'gulls' | 'swap' | 'twins';

export const sealLines = {
  title: 'Skip’s moon show',
  note: 'Skip’s note',
  send: 'Send Skip a copy',
  intro: 'Skip the seal hangs a paper moon over the stage.',
  sent: 'Skip hangs your copy of the paper moon over the stage.',
  ask: 'Who are “they”? What does your group want?',
  count: 'Count their windows. Then count the whole row.',
  model: 'Two stars out of three windows. That’s two thirds.',
  help: 'The writers say “we”. Who waved to them?',
};

// Each pair writes both requests. “They” always refers to the pair who waved.
export const sealNotes: Record<NoteId, { title: string; from: Crew; they: Mark; text: string }> = {
  seals: {
    title: 'The seals’ note', from: 'seals', they: 'star',
    text: 'Two gulls waved to us. They want the stars. Can we slide on the suns?',
  },
  gulls: {
    title: 'The gulls’ note', from: 'gulls', they: 'star',
    text: 'Can we sit on the suns? Skip and the pup waved. They want the stars!',
  },
  swap: {
    title: 'The seals’ wish', from: 'seals', they: 'sun',
    text: 'The gulls waved. They want suns. We want stars!',
  },
  twins: {
    title: 'The gulls’ wish', from: 'gulls', they: 'sun',
    text: 'Skip and the pup waved. They want the suns. Can we have the stars?',
  },
};

const acts = {
  seals: {
    sun: { title: 'Sun slide', result: 'The seals slide on suns. The pup slides backwards!' },
    star: { title: 'Achoo!', result: 'Under stars, Skip sneezes. Out pops a fish!' },
  },
  gulls: {
    sun: { title: 'A sunny nest', result: 'The gulls sit on suns. “My egg!”' },
    star: { title: 'A heart with wings', result: 'Under stars, two wings make a heart.' },
  },
};

export function sealAct(crew: Crew, mark: Mark) {
  return acts[crew][mark];
}
