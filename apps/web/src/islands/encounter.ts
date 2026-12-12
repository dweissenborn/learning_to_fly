export interface Episode {
  title: string;
  clue: string;
  ask: string;
  options: [string, string];
  correct: 0 | 1;
  hint: string;
  why: string;
  task: string;
  start: number;
  hops: number[];
  choices: [string, string];
  results: [string, string];
}

export interface Encounter {
  friend: string;
  place: string;
  call: string;
  episodes: [Episode, Episode];
}
