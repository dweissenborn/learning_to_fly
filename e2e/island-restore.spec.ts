import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { onboard, quiet } from './helpers';

test.beforeEach(quiet);

const click = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).click();
async function data(page: Page) {
  await click(page, 'Grown-ups');
  await click(page, 'Data and report');
}

async function restore(page: Page, backup: object, fresh: boolean) {
  await data(page);
  await page.getByLabel('Import a Learning to Fly file').setInputFiles({
    name: 'old-game.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByRole('checkbox', { name: /Use the file/ })).toBeChecked({ checked: fresh });
  await click(page, 'Import for Tester');
  await expect(page.getByText(/Restored missing progress/)).toBeVisible();
  await click(page, 'Back to the island');
  await page.reload();
}

function islandSave() {
  const builds = [
    ['Home Island', undefined, 'house', 2, 3, 5],
    ['Gull Island', 'gull', 'boat', 8, 2, 7],
    ['Reef Island', 'reef', 'turtle', 13, 5, 1],
    ['Cloud Hill', 'airfield', 'plane', 18, 6, 4],
    ['Australia', 'australia', 'koala', 28, 4, 6],
  ] as const;
  const routes = { gull: { to: 'reef', at: 5 }, takeoff: { to: 'island', at: 20 } };
  const islandsSeen = { gull: 5, reef: 10, airfield: 15, australia: 25 };
  const day = (i: number) => Date.UTC(2026, 0, 1 + i);
  const sessions = Array.from({ length: 33 }, (_, i) => [
    { id: `seed-s${i}`, ts: day(i), type: 'session', session: `seed-${i}`, action: 'start', strand: 'functional', skill: 'F1' },
    { id: `seed-f${i}`, ts: day(i) + 60000, type: 'session', session: `seed-${i}`, action: 'finish' },
  ]).flat();
  const pieces = builds.map(([, island, piece, i, x, y]) => ({ id: `island-${i}`, ts: day(i) + 62000, type: 'world', island, piece, x, y }));
  const backup = {
    app: 'wayfinder', version: 2, events: [...sessions, ...pieces], notes: [], game: [],
    settings: { name: 'Tester', onboarded: true, kitSeen: 5, routes, islandsSeen, journeyAnchor: { at: 5, stop: 1, step: 0, after: 0 } },
  };

  return { backup, builds, routes, islandsSeen, pieces };
}

test('a returning player sees the arcade, animal and lessons together and can get back to each island', async ({ page, hasTouch }) => {
  const { backup } = islandSave();
  const book = { games: {}, patches: ['maze', 'jump', 'tower'], stars: [] };
  await onboard(page);
  await restore(page, { ...backup, game: [
    { key: 'bookmark:arcade-australia', value: { page: '', ts: Date.now(), fields: { book } } },
  ] }, true);
  await page.setViewportSize(hasTouch ? { width: 390, height: 844 } : { width: 1093, height: 544 });
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const press = (name: string | RegExp) => hasTouch ? button(name).tap() : button(name).click();
  const arcade = button('Pixel arcade');
  await expect(arcade).toContainText('3 / 3');
  await page.evaluate(() => document.fonts.ready);
  for (const control of [arcade, button(/^Meet Gumnut/), button(/Start reading/)]) {
    await expect(control).toBeInViewport({ ratio: 1 });
  }
  await press('Cloud Hill');
  await press('My builds');
  await press('Pixel arcade');
  await expect(button('Back to Cloud Hill')).toBeInViewport({ ratio: 1 });
  await press('Back to Cloud Hill');
  await expect(arcade).toBeFocused();
  await expect(arcade).toBeInViewport({ ratio: 1 });
  await expect(button('My builds')).toHaveAttribute('aria-pressed', 'true');
  await press(/^Meet Tuft/);
  await press('Back to Cloud Hill');
  await expect(button(/^(Meet|Continue with) Tuft/)).toBeFocused();
  await expect(button('My builds')).toHaveAttribute('aria-pressed', 'true');
});

test('a v2 island backup keeps the original builds and quest progress on restore and reimport', async ({ page }) => {
  const { backup, builds, routes, islandsSeen, pieces } = islandSave();
  await onboard(page);
  for (const fresh of [true, false]) {
    await restore(page, backup, fresh);
    // Recording arrival as session 33 during import used to reset this quest to zero.
    await expect(page.getByRole('group', { name: 'Australia quest progress' })).toContainText('3 of 4');
    for (const [name, , piece, i] of builds) {
      await page.getByRole('group', { name: 'Your islands' }).getByRole('button', { name, exact: true }).click();
      const placed = page.locator('.build[data-earned="true"]');
      await expect(placed).toHaveAttribute('data-id', `island-${i}`);
      await expect(placed).toHaveAttribute('data-kind', piece);
      await expect(placed).toBeVisible();
    }
  }
  await data(page);
  const [file] = await Promise.all([page.waitForEvent('download'), click(page, 'Download game backup')]);
  const saved = JSON.parse(readFileSync(await file.path(), 'utf8'));
  expect(saved.settings).toMatchObject({ routes, islandsSeen });
  expect(saved.events.filter((e: { type: string }) => e.type === 'world')).toEqual(expect.arrayContaining(pieces));
  expect(saved.events.filter((e: { action: string }) => e.action === 'finish')).toHaveLength(33);
});

test('the same download can be selected again without leaving the import screen', async ({ page }) => {
  await onboard(page);
  await data(page);
  const picker = page.getByLabel('Import a Learning to Fly file');
  for (const [kind, message] of [['Download game backup', /Restored missing progress/], ['Export learning records (JSON)', 'Imported.']] as const) {
    const [file] = await Promise.all([page.waitForEvent('download'), click(page, kind)]);
    for (let i = 0; i < 2; i++) {
      await picker.setInputFiles(await file.path());
      await click(page, 'Import for Tester');
      await expect(page.getByText(message)).toBeVisible();
      await expect(picker).toHaveValue('');
    }
  }
});

test('overlapping games bring back missing sketches, stamps and a different fork without moving the learner', async ({ page }) => {
  const { backup } = islandSave();
  const bookmark = (name: string, fields: object) => ({ key: 'bookmark:' + name, value: { page: '', ts: Date.now(), fields } });
  await onboard(page);
  await restore(page, { ...backup, game: [
    bookmark('animal-gull', { book: { episode: 1, phase: 'result', at: 4, sketches: [0, 2] } }),
    bookmark('airmail', { mail: { next: 1, packed: 1, delivered: false, stamps: ['reading'] } }),
  ] }, true);
  await restore(page, {
    ...backup,
    settings: { ...backup.settings, routes: { ...backup.settings.routes, gull: { to: 'rail', at: 5 } },
      islandsSeen: { gull: 5, rail: 10, airfield: 15, australia: 25 } },
    events: backup.events.map(e => e.id === 'island-13' ? { ...e, id: 'rail-train', island: 'rail', piece: 'train' } : e),
    game: [
      bookmark('animal-gull', { book: { episode: 0, phase: 'result', at: 5, sketches: [0, 1] } }),
      bookmark('airmail', { mail: { next: 4, packed: 0, delivered: false, stamps: ['reading', 'story', 'today', 'math'] } }),
    ],
  }, false);
  await expect(page.getByRole('group', { name: 'Australia quest progress' })).toContainText('3 of 4');
  await click(page, 'Rail Coast');
  await expect(page.getByText('A visit to Rail Coast from another journey')).toBeVisible();
  await expect(page.locator('.build[data-id="rail-train"]')).toBeVisible();
  await click(page, 'Gull Island');
  await click(page, /^Visit Skip/);
  await expect(page.getByRole('heading', { name: 'Add a paper wave' })).toBeVisible();
  await click(page, /My sketchbook/);
  const album = page.getByRole('group', { name: 'My sketches' });
  await expect(album.getByRole('button')).toHaveCount(3);
  await expect(album.getByRole('button', { name: 'Sketch their reflections' })).toBeVisible();
  await click(page, 'My island');
  await click(page, 'Fly the mail');
  await expect(page.getByText('★ 4 of 4 places')).toBeVisible();
  await expect(page.getByText('1 plank', { exact: true })).toBeVisible();
});
