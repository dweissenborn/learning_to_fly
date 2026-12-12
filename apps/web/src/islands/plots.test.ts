import { describe, expect, it } from 'vitest';
import { freeTiles, ISLANDS, PIECES, placesOf, type Placed } from '../art';
import { routeOf } from '../flight/starChart';
import { encounters } from './atlas';
import { hasMiniature, reactions } from './Miniature';
import { plotsFor } from './plots';

describe('the painted islands', () => {
  it('has a drawing and a response for every build and every unlocked quest place', () => {
    const looks = [...PIECES.map(p => p.id), ...Object.values(ISLANDS).flatMap(d => placesOf(d).map(p => p.look))];
    for (const piece of new Set(looks)) {
      expect(hasMiniature(piece), piece).toBe(true);
      expect(reactions[piece]?.[1], piece).toBeTruthy();
    }
  });

  it('keeps every animal clue on the number line and gives two different endings', () => {
    for (const id of Object.keys(ISLANDS)) {
      const { episodes } = encounters[id];
      for (const e of episodes) {
        const { steps } = routeOf({ from: e.start, hops: e.hops });
        expect(steps.every(x => Number.isInteger(x) && x >= 0 && x <= 10), e.title).toBe(true);
        expect(e.options[e.correct], e.title).toBeTruthy();
        for (const pair of [e.options, e.choices, e.results]) expect(new Set(pair).size, e.title).toBe(2);
      }
    }
  });

  for (const d of Object.values(ISLANDS)) {
    it(d.name + ' keeps saved positions through unlocks and puts new pieces at the numbered spot', () => {
      const open = { done: d.steps.map(() => true), count: [], later: true };
      const closed = { done: d.steps.map(() => false), count: [], later: false };
      const saved: Placed[] = [];
      for (const piece of ['house','boat']) {
        const beach = piece === 'boat';
        const tiles = freeTiles(saved, true, beach, d, open);
        for (let i = 0; i < tiles.length; i++) {
          const { sites } = plotsFor(d, open, saved, { piece, peaksOpen: true });
          expect(sites.length).toBeGreaterThan(0);
          const { tile, spot } = sites[i % sites.length];
          expect(tile.region === 'beach').toBe(beach);
          saved.push({ island: d.id, id: piece+i, piece, x: tile.c, y: tile.r, ts: saved.length });
          const added = plotsFor(d, open, saved).plots[saved.length-1];
          expect(added.spot).toEqual(spot);
        }
        expect(plotsFor(d, open, saved, { piece, peaksOpen: true }).sites).toHaveLength(0);
      }
      const copy = structuredClone(saved);
      const { plots } = plotsFor(d, open, saved);
      const built = plots.filter(p => p.built);
      expect(built.map(p => p.id)).toEqual(saved.map(p => p.id));
      expect(built).toEqual(plotsFor(d, closed, saved).plots);
      expect(plots.filter(p => !p.built)).toHaveLength(placesOf(d, open).length);
      expect(plots.every(p => p.spot[0] > 0 && p.spot[0] < 1000 && p.spot[1] >= 80 && p.spot[1] < 550)).toBe(true);
      expect(saved).toEqual(copy);
    });
  }
});
