import { createContext, useContext } from 'react';
import { useArcade } from './book';
import { Btn } from '../ui';
import { games, playable, type Game } from './games';
import './arcade.css';

// Finishes from both the reading engine and optional modules use this same exit.
// The reward bookmark stays open until the learner actually leaves the finish.
export const Bonus = createContext<((id: string, game: Game, rewardId?: string) => void) | null>(null);

function Pad() {
  return <svg className="pixel-pad" aria-hidden viewBox="0 0 24 16" shapeRendering="crispEdges">
    <path fill="#102041" d="M4 0h16v2h2v4h1v4h1v5h-2v1h-5v-2h-2v-2H9v2H7v2H2v-1H0v-5h1V6h1V2h2z"/>
    <path fill="#64d3eb" d="M5 2h14v1h2v5h1v6h-4v-2h-2v-2H8v2H6v2H2V8h1V3h2z"/>
    <path fill="#fff6db" d="M5 2h14v2h1v5h-4v1H8V9H4V4h1z"/>
    <path fill="#14244c" d="M6 4h2v2h2v2H8v2H6V8H4V6h2z"/>
    <path fill="#e75257" d="M17 4h3v3h-3z"/>
    <path fill="#ba6032" d="M14 7h3v3h-3z"/>
  </svg>;
}

export function Patch({ game }: { game: Game }) {
  return <svg className="pixel-patch" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden>
    <path fill="#111936" d="M7 0h10v2h4v3h2v13h-3v3h-4v2H8v-2H4v-3H1V5h2V2h4z"/>
    <path fill="#ef9850" d="M7 2h10v2h3v2h1v11h-3v2h-3v2H9v-2H6v-2H3V6h1V4h3z"/>
    <path fill="#ffdf77" d="M7 2h10v2h3v2h1v7h-2v3h-3v2H8v-2H5v-3H3V6h1V4h3z"/>
    <path fill="#314888" d="M8 4h8v2h3v9h-3v2H8v-2H5V6h3z"/>
    {game === 'maze' ? <>
      <path fill="#76eee4" d="M6 8h12v4h-3v3H8v-3H6z"/>
      <path fill="#fffaea" d="M5 7h14v2h-3v2h-3v2H9v-2H7V9H5z"/>
    </> : game === 'tower' ? <>
      <path fill="#efa33c" d="M11 5h2v2h2v4h2v2H7v-2h2V7h2z"/>
      <path fill="#fff7b7" d="M10 7h3v2h-2v2h-1zm1 7h2v2h-2z"/>
    </> : <>
      <path fill="#fff9db" d="M11 5h2v2h2v2h2v2h-2v2h-2v2h-2v-2H9v-2H7V9h2V7h2z"/>
      <path fill="#ff7b76" d="M11 6h1v4H8V9h2V7h1zm1 4h4v1h-2v2h-1v1h-1z"/>
    </>}
  </svg>;
}

function Link({ id, onPlay }: { id: string; onPlay: () => void }) {
  const book = useArcade(id);
  return <Btn className="pixel-link" aria-label="Pixel arcade" aria-describedby={book?.patches.length ? 'arcade-count' : undefined} onPress={onPlay}>
    <Pad />Pixel arcade
    {!!book?.patches.length && <span className="pixel-count" id="arcade-count">{book.patches.length} / 3<span className="sr-only"> patches earned</span></span>}
  </Btn>;
}

export function ArcadeLink({ id, onPlay }: { id: string; onPlay: () => void }) {
  return playable(id) ? <Link key={id} id={id} onPlay={onPlay}/> : null;
}

const endings: Record<string, Game[]> = {
  home: ['maze','tower','jump','maze'], gull: ['tower','maze','maze','jump'],
  reef: ['maze','jump','tower','maze'], airfield: ['jump','jump','maze','tower'],
  australia: ['tower','jump','maze','tower'],
  cape: ['jump','maze','tower','jump'], fossil: ['maze','tower','jump','tower'],
  rail: ['tower','jump','maze','tower'], star: ['jump','maze','tower','jump'],
};
export function BonusGame({ id, page, game, rewardId }: { id: string; page?: number; game?: Game; rewardId?: string }) {
  const launch = useContext(Bonus);
  const title = game ?? endings[id]?.[page ?? 0];
  if (!launch || !title || !playable(id)) return null;
  return <Btn className="small pixel-link" onPress={() => launch(id,title,rewardId)}><Pad />Bonus game · {games[title].title}</Btn>;
}
