import { useRef, useState, type ReactNode } from 'react';
import { useBookmarkRef, useBookmarkState } from '../Bookmark';
import { sfx, stopSpeaking } from '../media';
import { Btn } from '../ui';
import { FlightScene, places, ports, start, type Port, type Trip } from './FlightScene';
import { FlightVoice } from './FlightVoice';
import { NightFlight, StarLink } from './NightFlight';
import { RippleLink } from './RippleIsland';
import { MoonLink } from './PaperMoon';
import { SealLink } from './SealRocks';
import { FlagLink } from './FlagLink';

type Letter = {
  port: Port; title: string; item: string; clue: string; need: string; total: number; reply: string;
};

const letters: Letter[] = [
  { port: 'reading', title: 'A light in the fog', item: 'lamps', clue: 'My tall tower helps ships find the way.',
    need: 'I need 2 lamps up top and 1 by the door.', total: 3, reply: 'All 3 lamps shine. A little boat blinks back through the fog!' },
  { port: 'story', title: 'A nest in the sky', item: 'planks', clue: 'A storm shook my house in the branches.',
    need: 'I need 5 planks. I have 2. Send the rest.', total: 3, reply: 'The roof is snug again. Look! Two owls are moving in.' },
  { port: 'today', title: 'The loose boats', item: 'ropes', clue: 'The tide is up. My boats float away from the pier.',
    need: 'I need 2 ropes for each of 2 boats.', total: 4, reply: 'Both boats are safe. A seal climbs up a rope for a nap.' },
  { port: 'math', title: 'A tail of light', item: 'lenses', clue: 'I look through a telescope to see the stars.',
    need: 'I need 1 big lens and 1 small lens.', total: 2, reply: 'We can see a comet! Its tail curls just like your scarf.' },
  { port: 'today', title: 'The seal parade', item: 'flags', clue: 'The seals want to sail from my wooden pier.',
    need: 'Send 3 blue flags and 2 gold flags.', total: 5, reply: 'Five flags fly over the harbour. The seals clap for you!' },
  { port: 'reading', title: 'A stair to the sea', item: 'steps', clue: 'My red and white tower lights the sea.',
    need: 'I need 7 steps to reach the lamp. I have 3. Send the rest.', total: 4, reply: 'I climb all 7 steps. The light dances on a whale’s back.' },
  { port: 'math', title: 'The star party', item: 'mats', clue: 'My round roof slides open to see the night sky.',
    need: 'Send 4 mats for kids and 2 for grown-ups.', total: 6, reply: 'Six friends lie down to watch a shower of shooting stars.' },
  { port: 'story', title: 'The night concert', item: 'bells', clue: 'Our owl band plays in a house up a tree.',
    need: 'We need 6 bells. We found 4. Send the rest.', total: 2, reply: 'The owl band rings all 6 bells. The moon peeks out to listen.' },
];

interface Logbook { next: number; packed: number; here?: Port; delivered: boolean; stamps: Port[] }
const blank: Logbook = { next: 0, packed: 0, delivered: false, stamps: [] };

// Shared with the island. Bookmarks are saved per learner on this device and never score a lesson.
export function IslandFlights({ children, onStars, onFriend, landscape, description, destination }: {
  children: ReactNode; onStars?: () => void; onFriend?: () => void; landscape?: string; description: string; destination?: Trip['to'];
}) {
  const book = useBookmarkRef('mail', blank).current;
  const lit = book.stamps.includes('math');
  return <FlightScene stamps={landscape ? [] : book.stamps} night={!landscape && book.next >= 4} explore
    onStars={lit && !landscape ? onStars : undefined} landscape={landscape} description={description}
    destination={destination} onFriend={onFriend}>{children}</FlightScene>;
}

export function IslandStarLink({ onPress }: { onPress: () => void }) {
  const book = useBookmarkRef('mail', blank).current;
  return book.stamps.includes('math') ? <StarLink onPress={onPress} /> : null;
}

export function AirMail({ post, onExit, onMail, onStars, onRipple, onMoon, onFlag, onSeal, stars, pictures }: {
  post?: React.ReactNode; onExit: () => void; onMail: () => void; onStars: () => void; onRipple: () => void; onMoon: () => void; onFlag: () => void; onSeal: () => void; stars: boolean; pictures: boolean;
}) {
  const [book, save] = useBookmarkState('mail', blank);
  const { packed, here, delivered, stamps, next } = book;
  const [trip, setTrip] = useState<Trip>(() => ({ from: { x: 846, y: 112 }, to: here ? places[here] : start }));
  const [hint, setHint] = useBookmarkState('hint', '');
  const heading = useRef<HTMLHeadingElement>(null);
  const lit = stamps.includes('math');
  if (stars && lit) return <NightFlight onMail={onMail} onRipple={onRipple} pictures={pictures} />;
  const letter = letters[next];
  const move = (change: number) => {
    stopSpeaking(); setHint('');
    sfx.tap(change > 0);
    save({ ...book, packed: packed + change });
  };
  const fly = (port: Port) => {
    stopSpeaking();
    const right = port === letter.port && packed === letter.total;
    setTrip({ from: trip.to, to: places[port], delivered: right ? port : undefined });
    save({ ...book, here: port, delivered: right, stamps: right && !stamps.includes(port) ? [...stamps, port] : stamps });
    if (right) {
      sfx.finish(); setHint('');
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else {
      sfx.soft();
      setHint(port !== letter.port ? places[port].hint + ' Try another stop.'
        : packed < letter.total ? 'Right stop! Pack a few more and fly here again.' : 'Right stop! Take some out and fly here again.');
    }
  };
  const readNext = () => {
    stopSpeaking(); sfx.place();
    setTrip({ from: trip.to, to: trip.to, parked: true });
    save({ ...book, next: (next + 1) % letters.length, packed: 0, delivered: false });
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
  const item = packed !== 1 ? letter.item : letter.item === 'lenses' ? 'lens' : letter.item.slice(0, -1);
  const completed = next === 3 ? 'All four places lit up! Follow the stars or fly more mail.'
    : next === 7 ? 'You flew all eight letters! Fly them again whenever you like.' : '★ Mail delivered!';
  const instruction = hint || 'Pack what they need. Pick a place on the map.';
  const note = delivered ? letter.reply : letter.clue + ' ' + letter.need;
  return <main className="mail-run">
    <div className="row mail-head">
      <h1 tabIndex={-1}>{next >= 4 ? 'Night flight' : 'Fly the mail'}</h1>
      <span className="spacer" />
      <span className="stamp-count">★ {stamps.length} of 4 places</span>
      <div className="journey-doors">
        <RippleLink onPress={onRipple} />
        <MoonLink onPress={onMoon} />
        <FlagLink onPress={onFlag} />
        <SealLink onPress={onSeal} />
      </div>
      {post}
    </div>
    <div className="dispatch">
      <section className="air-paper stack mail-note" aria-label="Island letter">
        <h2 tabIndex={-1} ref={heading}>{delivered ? 'Delivered to the ' + places[letter.port].name + '!' : letter.title}</h2>
        {delivered && <div className="vista arrival" data-scene={letter.port} aria-hidden><div className="horizon" />
          <span className="mail-wildlife" data-letter={next} />
        </div>}
        <p key={next} className="note-text">{note}</p>
        <FlightVoice lines={delivered ? [note, completed] : [note, instruction, ...ports.map(id => places[id].name)]}
          id={'mail-' + next + '-' + delivered + hint} />
        {!delivered ? <>
          <div role="group" className="counter" aria-label={'Pack ' + letter.item}>
            <Btn aria-label="Take one out" isDisabled={packed === 0} onPress={() => move(-1)}>−</Btn>
            <strong aria-live="polite">{packed} {item}</strong>
            <Btn aria-label="Add one" isDisabled={packed === 8} onPress={() => move(1)}>+</Btn>
          </div>
          <div className="mail-hold" aria-hidden>{Array.from({ length: 8 }, (_, i) => <span className={i < packed ? 'loaded' : ''} key={i} />)}</div>
        </> : <Btn className="sun-btn" onPress={readNext}>{next === 3 ? 'Fly at night' : next === 7 ? 'Fly by day' : 'Next letter'} <span aria-hidden>➜</span></Btn>}
        <div role="status" className="mail-hint">{delivered ? completed : instruction}</div>
      </section>
      <div className="stack mail-map">
        {lit && <StarLink onPress={onStars} />}
        <FlightScene stamps={stamps} trip={trip} onLand={delivered ? undefined : fly} night={next >= 4} onStars={lit ? onStars : undefined}>
          {ports.map(id => <Btn key={id} data-port={id} className={'pin' + (here === id && (hint || delivered) ? ' selected' : '')}
            isDisabled={delivered} onPress={() => fly(id)}>{places[id].name}</Btn>)}
        </FlightScene>
        {!lit && <p className="star-invite">Light up all 4 places to find a secret in the stars.</p>}
      </div>
    </div>
    <Btn className="small" onPress={onExit}><span aria-hidden>←</span> Back to my island</Btn>
  </main>;
}
