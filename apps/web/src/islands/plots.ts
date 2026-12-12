import { freeTiles, islandTiles, pieceById, placesOf, settle, type IslandDef, type IslandState, type Placed, type Region, type Tile } from '../art';
import { bluegum } from './bluegum';
import { harbor } from './harbor';
import { lagoon } from './lagoon';
import { meadow } from './meadow';
import { runway } from './runway';
import type { Setting, Spot } from './setting';

// A painting is a projection of the existing world log. Never write a screen
// coordinate to a save. A newly opened landmark always has its own reserved spot.
const settings: Record<string, Setting> = { home: harbor, australia: bluegum, gull: meadow, reef: lagoon, airfield: runway };
export type Plot = { id: string; name: string; piece: string; region: string; spot: Spot; built: boolean; size: number };
export type Site = { tile: Tile; name: string; spot: Spot };
export function plotsFor(island: IslandDef, state: IslandState, pieces: Placed[], placing?: { piece: string; peaksOpen: boolean }) {
  const setting = settings[island.id] ?? meadow;
  const ground = islandTiles(island);
  const taken = Object.values(setting.places);
  const nameOf = (region: Region) => region === 'beach' ? 'the beach' : island.names[region];
  // Keep existing landmarks (even ones still to open) clear of all builds.
  const clearance = ([x,y]: Spot, points = taken) => {
    let gap = 76;
    for (const [a,b] of points) gap = Math.min(gap, Math.max(Math.abs(a-x), Math.abs(b-y)));
    return gap;
  };
  function anchor(tile: Tile): Spot {
    const points = [...setting[tile.region]].sort(([x], [u]) => x - u);
    const row = ground.filter(t => t.region === tile.region);
    const before = row.filter(t => t.c - t.r < tile.c - tile.r || (t.c - t.r === tile.c - tile.r && t.r < tile.r));
    const index = Math.floor(before.length * points.length / row.length);
    const [x,y] = points[index];
    const free = points.map((spot,i) => ({ spot, rank: Math.abs(i - index) }))
      .sort((a,b) => a.rank - b.rank).find(p => clearance(p.spot) >= 68);
    if (free) return free.spot;

    // Busy neighbourhood. Fill nearby gaps in event order, never move an
    // earlier build or put the new button directly on top of an old one.
    let best = points[index], score = -Infinity;
    for (let a = 52; a <= 630; a += 20) for (let b = 124; b <= 529; b += 20) {
      const spot: Spot = [a,b];
      const water = clearance(spot, setting.beach);
      const terrain = tile.region === 'beach' ? 76 - water : water;
      const rank = clearance(spot) * 35 + terrain * 8 - Math.hypot(a-x, b-y);
      if (rank > score) { best = spot; score = rank; }
    }
    return best;
  }
  const plots: Plot[] = [];
  for (const p of settle(pieces, island)) {
    const piece = pieceById.get(p.piece);
    const matching = (t: Tile) => (t.region === 'beach') === !!piece?.beach;
    const tile = ground.find(t => t.c === p.x && t.r === p.y && matching(t))
      ?? ground.filter(matching).sort((a,b) => Math.hypot(a.c-p.x,a.r-p.y) - Math.hypot(b.c-p.x,b.r-p.y))[0];
    const spot = anchor(tile);
    taken.push(spot);
    plots.push({ id: p.id, name: piece?.name ?? p.piece, piece: p.piece, region: nameOf(tile.region), spot, built: true,
      size: Math.min(88, 75 + spot[1] * .04) });
  }
  const places = placesOf(island, state);
  places.forEach((p, i) => {
    if (!p.open) return;
    const spot = settings[island.id]?.places[p.look] ?? Object.values(setting.places)[i % 4];
    plots.push({ id: 'place-' + p.at, name: p.name, piece: p.look, region: island.name, spot, built: false, size: 71 });
  });

  const sites: Site[] = [];
  if (placing) {
    const available = freeTiles(pieces, placing.peaksOpen, pieceById.get(placing.piece)?.beach, island, state);
    const anchors = new Set<string>();
    for (const tile of available) {
      const spot = anchor(tile);
      const key = spot.join(',');
      if (anchors.has(key)) continue;
      anchors.add(key);
      sites.push({ tile, spot, name: nameOf(tile.region) });
    }
  }
  return { plots, sites };
}
