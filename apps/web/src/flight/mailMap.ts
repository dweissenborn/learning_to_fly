// Coordinates are in the same 1000 × 560 space as the painted chart.
export const places = {
  reading: { name: 'Lighthouse', x: 190, y: 142, flag: [248, 187], hint: 'Ships look for a light here.' },
  math: { name: 'Star dome', x: 613, y: 75, flag: [529, 75], hint: 'We watch the stars through a telescope here.' },
  story: { name: 'Treehouse', x: 801, y: 133, flag: [890, 198], hint: 'Our house is in the branches.' },
  today: { name: 'Dock', x: 445, y: 299, flag: [528, 383], hint: 'Boats tie up here.' },
};
export type Port = keyof typeof places;
export const ports = Object.keys(places) as Port[];
