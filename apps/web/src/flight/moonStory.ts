export const moonOrigins = {
  spout: 'Spray from Pip’s spout lands on the boat. A hidden map shines through!',
  tail: 'Pip’s tail flips the empty boat over. A tiny map is stuck underneath!',
};

export const moonText = {
  title: 'Loop’s paper show',
  map: 'A bat signed the map upside down.',
  intro: 'I’m Loop the bat. My paper bats hide a secret in their wings. Pick one arch. Fill every hook.',
  sign: 'Dry arches only. One bat per hook.',
  wetHint: 'Rain can soak the wings. Find the word dry.',
  countHint: 'Count the empty hooks. Each one needs a bat.',
  encore: 'How many new bats should wave?',
  replay: 'Wave again',
};

export const moonArches = { leaf: 'Leaf', shell: 'Shell', moon: 'Moon' };
export type ArchId = keyof typeof moonArches;
export type BridgeId = 'pond' | 'sea';
export type HookSet = { hooks: number; filled: number };
export type Encore = 'flowers' | 'rings' | 'splashes' | 'stars';
type Show = HookSet & { result: string; encore: Encore };
type Bridge = { name: string; arches: Record<ArchId, Show | null> };

// A wet arch stays in its usual place with a wet sign. Each dry arch opens its own show.
export const moonBridges: Record<BridgeId, Bridge> = {
  pond: {
    name: 'Pond bridge',
    arches: {
      leaf: { hooks: 5, filled: 2, encore: 'flowers', result: 'The paper wings open. A garden blooms upside down!' },
      shell: null,
      moon: { hooks: 8, filled: 4, encore: 'rings', result: 'A paper moon unfolds. Its twin shines in the pond!' },
    },
  },
  sea: {
    name: 'Sea bridge',
    arches: {
      leaf: null,
      shell: { hooks: 6, filled: 4, encore: 'splashes', result: 'The wings make waves. A little paper whale leaps out!' },
      moon: { hooks: 7, filled: 2, encore: 'stars', result: 'A paper moon rises over the sea. Stars light up the waves!' },
    },
  },
};

export function moonQuestion({ hooks, filled }: HookSet) {
  return hooks + ' hooks. ' + filled + (filled === 1 ? ' has a bat.' : ' have bats.') + ' How many more?';
}

export function moonFeedback(kind: 'empty' | 'extra', amount: number) {
  if (kind === 'empty') return (amount === 1 ? 'One hook is empty.' : amount + ' hooks are empty.') + ' Try more bats.';
  return (amount === 1 ? 'One bat has no hook.' : amount + ' bats have no hook.') + ' Try fewer bats.';
}

export function moonWaveLabel(n: number) {
  return n + (n === 1 ? ' bat' : ' bats');
}

// Use the same sentence on the board and in FlightVoice.
export function moonWave(encore: Encore, n: number) {
  const one = n === 1;
  const effect = {
    flowers: n + (one ? ' flower opens.' : ' flowers open.'),
    rings: n + (one ? ' ring spreads.' : ' rings spread.'),
    splashes: 'The whale makes ' + n + (one ? ' splash!' : ' splashes!'),
    stars: n + (one ? ' star shines.' : ' stars shine.'),
  };
  return moonWaveLabel(n) + (one ? ' waves. ' : ' wave. ') + effect[encore];
}
