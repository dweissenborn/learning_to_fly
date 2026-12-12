import { expect, test, type Page } from '@playwright/test';
import { axe, holdBookmarkWrites, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const click = (page: Page, name: string | RegExp) => button(page,name).click();

async function data(page: Page) {
  await click(page, 'Grown-ups');
  await click(page, 'Data and report');
}

test('the picture and number both work, and a detour keeps the actual landing and count', async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1093, height: 544 });
  await onboard(page);
  await setSettings(page, { pictures: true, motion: 'full' });
  await page.reload();
  await click(page, 'Ripple Island');
  await expect(page.locator('.skiff svg')).toHaveCount(3);
  await axe(page, 'Dot’s two notes');
  await click(page, 'Leaf sail, feather');
  await expect(page.getByRole('status')).toContainText('One clue fits');
  await expect(page.getByRole('status')).toContainText('two leaf sails');
  await click(page, 'Leaf sail, shell');
  const band = button(page, /Reed band.*2 pads ahead/);
  if (!isMobile) {
    await expect(band).toBeInViewport({ ratio: 1 });
    await expect(button(page, /Echo cave.*4 pads ahead/)).toBeInViewport({ ratio: 1 });
  }
  await band.click();
  await expect(button(page, 'Hop to pad 3')).toHaveAttribute('aria-current','location');
  // Tap the green leaf itself, above the number. A covered icon is a broken control.
  const pond = page.locator('.pond-stage');
  await pond.scrollIntoViewIfNeeded();
  const rect = (await pond.boundingBox())!;
  const x = rect.x + rect.width * 6.5/8, y = rect.y + rect.height * 404/562.5;
  if (isMobile) await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await expect(button(page, 'Hop to pad 7')).toHaveAttribute('aria-current','location');
  await expect(page.locator('.pond-letter')).toContainText('2 pads back');
  await click(page, 'Count with me');
  await expect(page.getByRole('status')).toContainText('7 − 2 = 5');
  await axe(page, 'counting back from a miss');
  await click(page, 'Today');
  await click(page, 'My island');
  await page.reload();
  await click(page, 'Ripple Island');
  await expect(page.getByRole('status')).toContainText('7 − 2 = 5');
  await button(page, 'Hop to pad 7').press('ArrowLeft');
  await expect(button(page, 'Hop to pad 6')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pond-sum')).toHaveText('7 − 2 = 5');
  await expect(button(page, 'A drum for the band')).toBeVisible();
  await expect(button(page, 'A light with wings')).toHaveCount(0);
  await click(page, 'Back to my island');
  await expect(button(page, 'Ripple Island')).toBeFocused();
  await expect(button(page, 'Ripple Island')).toBeInViewport();
});

test('all four letters can end on either shore, and the album leaves the next clue intact', async ({ page }) => {
  await onboard(page);
  await setSettings(page, { pictures: false, motion: 'off', sound: false, theme: 'contrast' });
  await page.reload();
  await click(page, 'Ripple Island');
  await expect(page.locator('.skiff svg')).toHaveCount(0);
  for (const [letter, boat, band, cave] of [
    ['', 'Leaf sail, shell', 'Two little frogs', 'A ring spreads'],
    ['A drum for the band', 'Cloth sail, feather', 'Thump, thump', 'Two small stones'],
    ['A light with wings', 'Leaf sail, feather', 'Tiny lights climb', 'Its twin shines'],
    ['A song for Pip', 'Cloth sail, shell', 'Up goes a spout', 'Pip waves a tail'],
  ]) {
    if (letter) await click(page,letter);
    await click(page,boat);
    await click(page,/^Reed band/);
    await click(page,'Hop to pad 5');
    await expect(page.locator('.pond-letter')).toContainText(band);
    await click(page,'Hop to Echo cave');
    await click(page,'Hop to pad 7');
    await expect(page.locator('.pond-letter')).toContainText(cave);
    await expect(page.locator('.pond-show')).toHaveCount(1);
  }
  await expect(page.locator('.song-boat')).toBeVisible();
  await expect(page.locator('.pond-tail')).toBeVisible();
  expect(await page.locator('.pond-stage').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await click(page,'A drum for the band');
  await click(page,'Cloth sail, shell');
  await click(page,'My scenes · 8');
  await expect(page.locator('.pond-card')).toHaveCount(8);
  await axe(page,'album in high contrast');
  await click(page,/A light with wings.*Echo cave/);
  await expect(page.locator('.pond-light')).toHaveCount(20);
  await click(page,'Play Dot’s tune');
  await click(page,'Stop song');
  await click(page,'Back to my trip');
  await expect(button(page,'Cloth sail, shell')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('status')).toContainText('Tuft’s shirt is cloth');
  await page.goBack();
  await expect(button(page,'Ripple Island')).toBeFocused();
});

test('a close during a hop and two file restores protect different scenes and the active trip', async ({ page, browser }) => {
  test.setTimeout(90000);
  await onboard(page);
  await click(page,'Ripple Island');
  await click(page,'Leaf sail, shell');
  await click(page,/^Echo cave/);
  await holdBookmarkWrites(page);
  await click(page,'Hop to pad 7');
  await click(page,'A light with wings');
  await click(page,'Leaf sail, feather');
  await click(page,/^Reed band/);
  await click(page,'Hop to pad 4');
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('ltf.ripple.wayfinder.')).length)).toBeGreaterThanOrEqual(5);
  await page.reload();
  await click(page,'Ripple Island');
  await expect(button(page,'Hop to pad 4')).toHaveAttribute('aria-current','location');
  await expect(button(page,'My scenes · 1')).toBeVisible();
  await click(page,'Back to my island');
  await data(page);
  const [file] = await Promise.all([page.waitForEvent('download'), click(page,'Download game backup')]);
  const copy = await browser.newPage();
  try {
    await quiet({page:copy});
    await onboard(copy);
    await click(copy,'Ripple Island');
    await click(copy,'Leaf sail, shell');
    await click(copy,/^Reed band/);
    await click(copy,'Hop to pad 5');
    await click(copy,'Hop to Echo cave');
    await click(copy,'Hop to pad 8');
    for (let i=0; i<2; i++) {
      await click(copy,'Back to my island');
      await data(copy);
      await copy.getByLabel('Import a Learning to Fly file').setInputFiles(await file.path());
      await click(copy,'Import for Tester');
      await expect(copy.getByText(/Restored missing progress/)).toBeVisible();
      await copy.reload();
      await click(copy,'Ripple Island');
      await expect(button(copy,'Hop to pad 8')).toHaveAttribute('aria-current','location');
      await click(copy,'My scenes · 2');
      await expect(button(copy,/wrote back.*Reed band/)).toBeVisible();
      await expect(button(copy,/wrote back.*Echo cave/)).toBeVisible();
      await click(copy,'Back to my trip');
    }
  } finally { await copy.close(); }
});

test('Pip shares an eight-beat song while the flight, packed mail and island stay put', async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1093, height: 544 });
  await onboard(page);
  const fields = {
    stars: { page: 'island', leg:'mist', finished: ['song','mist'], drafts: {} },
    mail: { next: 4, packed: 3, here: 'story', delivered: false, stamps: ['reading','today','story','math'] },
    tune: ['pip','pip','mum','pip','mum','mum','mum','pip'],
  };
  await page.evaluate(async fields => {
    const request = indexedDB.open('wayfinder');
    await new Promise<void>(res => { request.onsuccess = () => res(); });
    const tx = request.result.transaction('kv','readwrite');
    tx.objectStore('kv').put({ key: 'bookmark:airmail', value: { page:'', ts:Date.now(), fields } });
    await new Promise<void>(res => { tx.oncomplete = () => res(); });
    request.result.close();
  },fields);
  await page.reload();
  await click(page,'Fly the mail');
  await click(page,'Ripple Island');
  await click(page,'Leaf sail, shell');
  await click(page,'Back to Fly the mail');
  await expect(button(page,'Ripple Island')).toBeFocused();
  await expect(page.getByText('3 flags')).toBeVisible();
  await click(page,'My island');
  await click(page,'Visit Whalesong Island');
  await click(page,'Ripple Island');
  await click(page,/^Echo cave/);
  await click(page,'Hop to pad 7');
  await expect(page.getByRole('img',{name:'Pip, Pip, Mum, Pip, Mum, Mum, Mum, Pip'})).toBeVisible();
  await click(page,'Play my Whalesong tune');
  await expect(page.locator('.pond-notes [data-on="true"]')).toHaveCount(1);
  await click(page,'Back to Whalesong Island');
  await expect(button(page,'Ripple Island')).toBeFocused();
  await expect(button(page,'Ripple Island')).toBeInViewport();
  await click(page,'Sing with Pip');
  await expect(page.getByText('8 of 8 beats')).toBeVisible();
  expect(await page.locator('.beats li').evaluateAll(els => els.map(el => el.getAttribute('aria-label')?.toLowerCase()))).toEqual(fields.tune);
});
