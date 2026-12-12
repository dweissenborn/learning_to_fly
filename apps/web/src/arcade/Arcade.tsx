import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { saveArcade, useArcade } from './book';
import { ISLANDS } from '../art';
import { FlightVoice } from '../flight/FlightVoice';
import { encounters } from '../islands/atlas';
import { sfx, stopSpeaking } from '../media';
import { Btn } from '../ui';
import { Patch } from './Launch';
import { describeSign } from './clues';
import { paint, targetAt, type Travel } from './draw';
import { cartridges, directions, games, instruction, ladders, move, open, order, startRun,
  type Game, type GameBook, type Move, type Point, type Run } from './games';

const keys: Record<string, Move> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', 1: 1, 2: 2, 3: 3 };
const ways = ['left','up','right','down'] as const;
const arrows = { left:'←', up:'↑', right:'→', down:'↓' };
const controls = {
  maze: 'Tap a path or use the arrows.',
  tower: 'Go to a ladder. Tap it again or press Climb.',
  jump: 'Tap a platform or turn and pick a hop.',
};

function location(run: Run, id: string) {
  const { x,y } = run;
  if (run.game === 'jump') return 'On ' + x + ', facing ' + (run.facing === 1 ? 'right' : 'left') + '.';
  if (run.game === 'tower') {
    const sign = ladders(id,run.round,y);
    const left = describeSign(sign.x === 1 ? sign.answer : sign.other);
    const right = describeSign(sign.x === 5 ? sign.answer : sign.other);
    return 'Left ladder ' + left + '. Right ladder ' + right + '. ' +
      (x === 1 || x === 5 ? 'Ready at ' + (x === 1 ? left : right) + '.' : 'At spot ' + (x+1) + ' of 7. Ladders at 2 and 6.');
  }
  const { rows } = order(id,run.round);
  const exits = ways.filter(dir => open(rows, x+directions[dir].x, y+directions[dir].y));
  return 'Row ' + (y+1) + ', column ' + (x+1) + '. Paths ' + exits.join(', ') + '.';
}

type Scene = { id: string; run: Run; motion?: Travel; hint?: boolean; onTap?: (p: Point) => void };
function Screen({ id, run, motion, hint = false, onTap }: Scene) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pan = useRef(0);
  const interactive = !!onTap;
  useLayoutEffect(() => {
    const p = canvas.current?.getContext('2d', { alpha: false });
    if (!p) return;
    p.imageSmoothingEnabled = false;
    const epoch = performance.now();
    let frame = 0;
    function draw(time: number) {
      const t = (time-epoch)/1000;
      const animate = interactive && t < 4.5 && !document.hidden && document.documentElement.dataset.motion === 'full';
      pan.current = paint(p!, id, run, animate ? motion : undefined, hint, animate ? Math.max(0,t) : 4.5);
      if (animate) frame = requestAnimationFrame(draw);
    }
    draw(epoch);
    return () => cancelAnimationFrame(frame);
  }, [id, run, motion, hint, interactive]);
  return <canvas ref={canvas} width="256" height="144" role="img" tabIndex={interactive ? -1 : undefined} aria-hidden={!interactive}
    aria-label={encounters[id].friend + '. ' + (run.won ? instruction(run,id).ending : location(run,id))}
    onClick={onTap && (e => {
      e.currentTarget.focus({ preventScroll: true });
      const box = e.currentTarget.getBoundingClientRect();
      const spot = targetAt(run,(e.clientX-box.left)*256/box.width,(e.clientY-box.top)*144/box.height,pan.current);
      if (spot) onTap(spot);
    })} />;
}

function Pad({ run, onMove }: { run: Run; onMove: (m: Move) => void }) {
  const face = run.facing === 1 ? 'right' : 'left';
  return <div role="group" aria-label="Game controls" className={'pixel-keys ' + run.game}>
    {run.game === 'jump' ? <>
      <Btn className="turn" onPress={() => onMove('turn')}><span aria-hidden>↶</span> Turn</Btn>
      {([1,2,3] as const).map(n => <Btn key={n} aria-label={'Hop ' + n + ' ' + face} onPress={() => onMove(n)}>
        <span>{n}</span><span aria-hidden>{arrows[face]}</span>
      </Btn>)}
    </> : ways.map(dir => run.game === 'tower' && dir === 'down' ? null :
      <Btn key={dir} className={'go-' + dir} aria-label={run.game === 'tower' && dir === 'up' ? 'Climb' : 'Move ' + dir} onPress={() => onMove(dir)}>
        <span aria-hidden>{arrows[dir]}</span>{run.game === 'tower' && dir === 'up' && 'Climb'}
      </Btn>)}
  </div>;
}

function Counter({ run, id }: { run: Run; id: string }) {
  const { total } = order(id,run.round);
  const n = run.game === 'maze' ? run.found.length : run.game === 'tower' ? run.y : run.step;
  return <div className="pixel-meter">
    <span>{instruction(run,id).progress}</span>
    <span aria-hidden className="pixel-slots">
      {Array.from({ length: run.game === 'maze' ? total : 3 }, (_,i) => <i key={i} data-full={i<n} />)}
    </span>
    {run.secret && <span className="pixel-star" aria-label="Star found" role="img">★</span>}
  </div>;
}

function Menu({ id, book, select }: { id: string; book: GameBook; select: (run: Run) => void }) {
  const friend = encounters[id].friend;
  return <>
    <p className="pixel-invite">Play as <strong>{friend}</strong>. Pick a game.</p>
    <div className="pixel-rack" role="group" aria-label="Choose a game">
      {cartridges.map(key => {
        const info = games[key], game = book.games[key];
        const run = !game || game.won ? startRun(id,key,game ? game.round + 1 : 0) : game;
        const action = !game ? 'Play' : game.won ? 'New trail' : 'Continue';
        return <Btn key={key} className={'pixel-cart ' + key} aria-label={action + ' ' + info.title}
          aria-describedby={'call-' + key + ' finds-' + key} onPress={() => select(run)}>
          <span className="cart-label">
            <Screen id={id} run={run} />
            <strong>{info.title}</strong><span id={'call-' + key}>{info.call}</span>
          </span>
          <span className="cart-foot">
            <b>{action} <span aria-hidden>▶</span></b>
            <span id={'finds-' + key} className="patch-label">
              {book.patches.includes(key) && <><Patch game={key} />{info.badge} patch</>}
              {book.stars.includes(key) && <span className="pixel-star" role="img" aria-label="Star found">★</span>}
            </span>
          </span>
        </Btn>;
      })}
    </div>
    <FlightVoice lines={['Play as ' + friend + '. Pick a game.', ...cartridges.flatMap(k => [games[k].title, games[k].call])]} id={'games-' + id} />
  </>;
}

type ArcadeProps = { id: string; game?: Game; onSelect: (game?: Game) => void; onExit: () => void; back: string };
export function Arcade(props: ArcadeProps) {
  const book = useArcade(props.id);
  return book ? <Play {...props} book={book} /> : null;
}

function Play({ id, game, onSelect, onExit, back, book }: ArcadeProps & { book: GameBook }) {
  const [run, setRun] = useState(() => game ? book.games[game] ?? startRun(id,game) : undefined);
  const [saveFailed, setSaveFailed] = useState(false);
  const [hint, setHint] = useState(false);
  const [motion, setMotion] = useState<Travel>();
  const [message, say] = useState('');
  const [take, replay] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  const help = useRef<HTMLDivElement>(null);
  const consoleFrame = useRef<HTMLDivElement>(null);
  const won = run?.won;
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll:true });
    // Start at the menu or game on short screens. Activities are just above.
    const main = title.current?.closest('main');
    if (main && innerHeight < 700) window.scrollTo(0,main.getBoundingClientRect().top+scrollY);
    else window.scrollTo(0,0);
  }, [run?.game, run?.round, won]);
  useLayoutEffect(() => {
    if ((!hint && !message) || !help.current || !consoleFrame.current) return;
    const box = consoleFrame.current.getBoundingClientRect(), text = help.current.getBoundingClientRect();
    const top = text.left < box.right ? box.bottom + 8 : 6;
    const keys = help.current.previousElementSibling!.getBoundingClientRect();
    const start = text.bottom-keys.top < innerHeight-top-6 ? keys.top : text.top;
    if (start < top) window.scrollBy(0,start-top);
    else if (text.bottom > innerHeight) window.scrollBy(0,Math.min(start-top, text.bottom-innerHeight+8));
  }, [hint, message]);

  function save(next: Run) {
    void saveArcade(id,next).then(() => setSaveFailed(false), () => setSaveFailed(true));
    setRun(next);
  }
  function select(next?: Run) {
    stopSpeaking();
    onSelect(next?.game);
    setHint(false); setMotion(undefined); say('');
    // A look around a game must not create an empty save that masks a backup.
    if (next && next.round > (book.games[next.game]?.round ?? 0)) save(next);
    else setRun(next);
    if (next) sfx.pixel([392,523,784]);
  }
  function play(action: Move | Point) {
    if (!run || run.won) return;
    const { next, path, message } = move(run,id,action);
    say(message ?? '');
    if (next === run) { setMotion(undefined); return; }
    const earned = next.found.length > run.found.length || next.step > run.step || next.game === 'tower' && next.y > run.y;
    if (earned || next.won) setHint(false);
    setMotion({ from:run, path });
    save(next);
    if (next.won) sfx.pixel([392,523,659,784,659,1047]);
    else if (earned || next.secret !== run.secret) sfx.pixel([659,988]);
    else if (run.game === 'jump' && run.x !== next.x) sfx.pixel([330,523]);
    else sfx.pixel([330]);
  }
  function keyDown(e: KeyboardEvent) {
    if (!run || won || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const move = keys[e.key];
    if (move === undefined || typeof move === 'number' && run.game !== 'jump' ||
      move === 'down' && run.game !== 'maze' || move === 'up' && run.game === 'jump') return;
    e.preventDefault();
    if (!e.repeat) play(move);
  }

  const info = run && games[run.game];
  const clue = run && instruction(run,id);
  const prompt = won ? clue?.ending : clue?.note;
  const position = run && !won ? location(run,id) : '';
  const feedback = hint && clue?.hint.startsWith(message) ? '' : message;
  const leave = <Btn className="small" onPress={onExit}><span aria-hidden>←</span> Back to {back}</Btn>;
  const lines = [prompt, !won && feedback, hint && clue?.hint, !won && clue?.progress, position, run && !won && controls[run.game]].filter(Boolean) as string[];
  return <main className="pixel" onKeyDown={keyDown}>
    <div className="pixel-head">
      <h1 ref={title} tabIndex={-1}>{info?.title ?? 'Pixel arcade'}</h1>
      <span className="pixel-island">{ISLANDS[id].name}</span>
      {run ? <Btn className="small" onPress={() => select()}>All games</Btn> : leave}
    </div>
    {saveFailed && <p role="alert">This move did not save. Keep this page open and ask a grown-up for help.</p>}
    {!run || !clue || !info ? <Menu id={id} book={book} select={select}/> :
      <div className="pixel-stage">
        <div ref={consoleFrame} className="pixel-case">
          <Screen key={take} id={id} run={run} motion={motion} hint={hint} onTap={play}/>
          <Counter run={run} id={id}/>
        </div>
        <div className="pixel-board">
          <div className="pixel-note" aria-live="polite" aria-atomic="true">
            <h2>{won ? <span className="patch-label"><Patch game={run.game}/>{info.badge} patch earned!</span> : encounters[id].friend.split(' ')[0] + ' · Trail ' + (run.round+1)}</h2>
            <p>{prompt}</p>
            {!won && <span className={run.game === 'jump' ? 'pixel-landing' : 'sr-only'}>{position}</span>}
          </div>
          {!won ? <>
            <Pad run={run} onMove={play} />
            <div ref={help} className="pixel-guide" role="status">
              {feedback && <p className="pixel-help">{feedback}</p>}
              {hint && <p className="pixel-help">{clue.hint}</p>}
              {!message && !hint && <p>{controls[run.game]}</p>}
            </div>
          </> : <Btn className="sun-btn" onPress={() => select(startRun(id,run.game,run.round+1))}>Next trail <span aria-hidden>➜</span></Btn>}
          <div className="row pixel-tools">
            <FlightVoice lines={lines} id={['arcade',id,run.game,run.round,run.step,run.game === 'tower' ? run.y : '',run.found.length,won,hint].join('-')}/>
            {won && <Btn className="small pixel-replay" onPress={() => {
              setMotion(undefined); replay(n => n+1);
              sfx.pixel([392,523,659,784,659,1047]);
              consoleFrame.current?.scrollIntoView({ block:'nearest' });
            }}>Play ending again</Btn>}
            {!won && <Btn className="small" aria-pressed={hint} onPress={() => { setMotion(undefined); setHint(!hint); }}>{hint ? 'Hide hint' : 'Show a hint'}</Btn>}
          </div>
        </div>
      </div>}
    {run && <div className="row pixel-foot">
      {leave}
      <span className="muted">{encounters[id].friend} · {book.patches.length} of 3 patches</span>
    </div>}
  </main>;
}
