import { test, expect, type Page } from '@playwright/test';
import { axe, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
function controller(page: Page, touch = false) {
  const screen = page.locator('.pixel-case canvas');
  const press = (name: string | RegExp) => touch ? button(page,name).tap() : button(page,name).click();
  async function tap(x: number,y: number) {
    const box = await screen.boundingBox();
    const position = { x: x*box!.width/256, y: y*box!.height/144 };
    if (touch) await screen.tap({ position });
    else await screen.click({ position });
  }
  return { press, tap, screen, meter: page.locator('.pixel-meter') };
}

test('a sketch leads to a playable maze and the same story ending after a detour', async ({ page, hasTouch }) => {
  await onboard(page);
  const { press, tap, meter, screen } = controller(page,hasTouch);
  await setSettings(page, { motion:'off' });
  await page.reload();
  await press(/^Meet Milo/);
  await press('A shell');
  await press('One more');
  await press('Choose 3');
  await press('Tap back');
  await press('Bonus game · Pocket Post');
  await expect(meter).toContainText('0 of 3 shells');
  await press('Move down');
  await expect(page.getByText('Try an open path.')).toBeVisible();
  await press('Show a hint');
  await expect(page.getByText(/2 \+ 1 = 3/)).toBeVisible();
  await axe(page,'Pocket Post');
  await tap(24,27);
  await expect(meter).toContainText('1 of 3 shells');
  const frame = await screen.evaluate(c => (c as HTMLCanvasElement).toDataURL());
  await page.waitForTimeout(180);
  expect(await screen.evaluate(c => (c as HTMLCanvasElement).toDataURL())).toBe(frame);
  await press('Today');
  await press('My island');
  await press(/^Continue with Milo/);
  await press('Bonus game · Pocket Post');
  await expect(meter).toContainText('1 of 3 shells');
  await tap(102,119);
  await tap(180,27);
  await expect(meter).toContainText('3 of 3 shells');
  await tap(232,27);
  await expect(page.getByRole('heading', { name:'Wing patch earned!' })).toBeVisible();
  await press('Back to Milo’s story');
  await expect(page.getByText(/dock sounds like a drum/)).toBeVisible();
  await press('Try the other ending');
  await press('Wave hello');
  await expect(button(page,'Bonus game · Treetop Lift')).toBeVisible();
});

test('a ladder number is a real target and the arrow keys still work after pointing', async ({ page, hasTouch }) => {
  await onboard(page);
  const { press, tap, meter } = controller(page,hasTouch);
  await press('Pixel arcade');
  await axe(page,'game menu');
  await press('Play Treetop Lift');
  await tap(174,120);
  await page.keyboard.press('ArrowUp');
  await expect(page.getByText(/2 comes before 5/)).toBeVisible();
  await press('Show a hint');
  await expect(page.getByText(/2 comes before 5/)).toHaveCount(1);
  await expect(page.getByText(/Walk left/)).toBeVisible();
  await axe(page,'ladder hint');
  await tap(82,120);
  await page.keyboard.press('ArrowUp');
  await expect(meter).toContainText('1 of 3');
  await expect(page.getByText(/Milo has a letter for Ada/)).toBeVisible();
  await expect(page.locator('.pixel-case canvas')).toHaveAccessibleName(/Right ladder a postbox/);
  await press('Climb');
  await expect(page.getByText(/A letter goes in a postbox/)).toBeVisible();
  await tap(174,88);
  await press('Climb');
  await expect(meter).toContainText('2 of 3');
  await tap(62,55);
  await tap(62,55);
  await expect(page.getByRole('heading', { name:'Bell patch earned!' })).toBeVisible();
  await press('Next trail');
  await expect(meter).toContainText('0 of 3');
  await press('All games');
  await expect(button(page,'Continue Treetop Lift')).toContainText('Bell patch');
});

test('hop in both directions, count from a safe landing and resume the same trail', async ({ page, hasTouch }) => {
  await onboard(page);
  const { press, meter } = controller(page,hasTouch);
  await press('Pixel arcade');
  await press('Play Cloud Hop');
  await press('Hop 3 right');
  await expect(page.getByText(/On 4, facing right/)).toBeVisible();
  await press('Show a hint');
  await expect(page.getByText(/From 4, hop 1 left/)).toBeVisible();
  await axe(page,'Cloud Hop');
  await press('Turn');
  await press('Hop 1 left');
  await expect(meter).toContainText('1 of 3');
  await press('My island');
  await page.reload();
  await press('Pixel arcade');
  await press('Continue Cloud Hop');
  await expect(meter).toContainText('1 of 3');
  await expect(page.getByText(/On 3, facing left/)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('3');
  await expect(meter).toContainText('2 of 3');
  await press('Turn');
  await press('Hop 1 left');
  await expect(page.getByRole('heading',{ name:'Kite patch earned!' })).toBeVisible();
  await axe(page,'Kite patch');
  await press('Back to Home Island');
  await expect(button(page,'Pixel arcade')).toContainText('1 / 3');
});

async function holdBookmarkWrites(page: Page) {
  // Hold the bookmark store until the document goes away. This reproduces
  // a reload on the last frame without depending on the speed of the disk.
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('wayfinder');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv','readwrite');
      const kv = tx.objectStore('kv');
      const end = performance.now() + 10000;
      function hold() {
        kv.get('settings').onsuccess = () => {
          if (performance.now() < end) hold();
          resolve();
        };
      }
      hold();
      tx.oncomplete = () => db.close();
    };
  }));
}

test('closing during a pending first move keeps the landing for this learner', async ({ page, hasTouch }) => {
  await onboard(page);
  const { press, meter } = controller(page,hasTouch);
  await press('Pixel arcade');
  await press('Play Cloud Hop');
  await holdBookmarkWrites(page);
  await press('Hop 2 right');
  await expect(meter).toContainText('1 of 3');
  await page.reload();
  await press('Pixel arcade');
  await expect(button(page,'Continue Cloud Hop')).toBeVisible();
  await press('Continue Cloud Hop');
  await expect(meter).toContainText('1 of 3');
  await expect(page.getByText(/On 3, facing right/)).toBeVisible();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('ltf.arcade.')))).toEqual([]);
});

test('a star survives starting the next trail before the winning move saves', async ({ page, hasTouch }) => {
  await onboard(page);
  const { press, meter } = controller(page,hasTouch);
  const star = page.getByRole('img',{ name:'Star found' });
  const trail = page.getByRole('heading',{ name:'Milo · Trail 2' });
  await press('Pixel arcade');
  await press('Play Cloud Hop');
  await press('Hop 2 right');
  await expect(meter).toContainText('1 of 3');
  await holdBookmarkWrites(page);
  await press('Hop 1 right');
  await expect(star).toBeVisible();
  await press('Hop 2 right');
  await press('Turn');
  await press('Hop 1 left');
  await press('Next trail');
  await expect(trail).toBeVisible();
  await page.reload();
  await press('Pixel arcade');
  const jump = button(page,'Continue Cloud Hop');
  await expect(jump.getByRole('img',{ name:'Star found' })).toBeVisible();
  await expect(jump).toContainText('Kite patch');
  await press('Continue Cloud Hop');
  await expect(trail).toBeVisible();
  await expect(star).toHaveCount(0);
});

test('game backup merges patches and absent games while keeping an active trail', async ({ page, browser }) => {
  const data = async (p: Page) => {
    await button(p,'Grown-ups').click();
    await button(p,'Data and report').click();
  };
  await onboard(page);
  const { press, tap } = controller(page);
  await press('Pixel arcade');
  await press('Play Pocket Post');
  await tap(24,27);
  await press('All games');
  await press('Play Cloud Hop');
  await press('Hop 2 right');
  await press('Hop 3 right');
  await press('Turn');
  await press('Hop 1 left');
  await press('My island');
  await data(page);
  const [file] = await Promise.all([page.waitForEvent('download'), press('Download game backup')]);
  const copy = await browser.newContext();
  try {
    const other = await copy.newPage();
    await quiet({ page: other });
    await onboard(other);
    const { press, meter } = controller(other);
    await press('Pixel arcade');
    // Looking at the maze before importing must not keep its saved place out.
    await press('Play Pocket Post');
    await press('All games');
    await press('Play Cloud Hop');
    await press('Hop 3 right');
    await press('My island');
    for (let i = 0; i < 2; i++) {
      await data(other);
      await other.getByLabel('Import a Learning to Fly file').setInputFiles(await file.path());
      await press('Import for Tester');
      await expect(other.getByText(/Restored missing progress/)).toBeVisible();
      await other.reload();
      await press('Pixel arcade');
      const jump = button(other,'Continue Cloud Hop');
      await expect(jump).toContainText('Kite patch');
      await expect(jump).toContainText('★');
      await jump.click();
      await expect(other.getByText(/On 4, facing right/)).toBeVisible();
      await press('All games');
      await press('Continue Pocket Post');
      await expect(meter).toContainText('1 of 3 shells');
      await press('My island');
    }
  } finally { await copy.close(); }
});

test('two open tabs cannot trade a finished maze for an unfinished jump', async ({ page, context }) => {
  await onboard(page);
  await setSettings(page, { motion:'off' });
  await page.reload();
  const first = controller(page);
  await first.press('Pixel arcade');
  await first.press('Play Pocket Post');
  const other = await context.newPage();
  await quiet({ page: other });
  await other.goto('/');
  const second = controller(other);
  await second.press('Pixel arcade');
  await second.press('Play Cloud Hop');

  await first.tap(24,27);
  await first.tap(102,119);
  await first.tap(206,119);
  await first.tap(180,27);
  await first.tap(232,27);
  await expect(page.getByRole('heading',{ name:'Wing patch earned!' })).toBeVisible();
  await second.press('Hop 2 right');
  await second.press('All games');
  await expect(button(other,'New trail Pocket Post')).toContainText('Wing patch');
  await page.reload();
  await first.press('Pixel arcade');
  await expect(button(page,'New trail Pocket Post')).toContainText('★');
  await first.press('Continue Cloud Hop');
  await expect(first.meter).toContainText('1 of 3');
  await other.close();
});

test('a broken game in a file leaves a restored island and the arcade usable', async ({ page }) => {
  await onboard(page);
  const { press } = controller(page);
  await press('Grown-ups');
  await press('Data and report');
  const data = { app:'wayfinder', version:2, notes:[],
    events:[{ type:'world', piece:'arcade', id:'old-arcade', ts:1, x:4,y:5 }],
    game:[{ key:'bookmark:arcade-home', value:{ ts:1, page:'', fields:{ book:{ games:{ jump:{} } } } } }],
  };
  await page.getByLabel('Import a Learning to Fly file').setInputFiles({
    name:'old.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(data)),
  });
  await press('Import for Tester');
  await expect(page.getByText(/Skipped 1 expired or unreadable entry/)).toBeVisible();
  await press('Back to the island');
  await page.locator('.build[data-id="old-arcade"]').click();
  await press('Play here');
  await press('Play Cloud Hop');
  await expect(page.getByText(/On 1, facing right/)).toBeVisible();
});
