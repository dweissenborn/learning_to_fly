import { expect, test, type Page } from '@playwright/test';
import { axe, holdBookmarkWrites, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
const button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' });
const click = (p: Page, name: string | RegExp) => button(p, name).click();

async function letter(p: Page) {
  await click(p,'Fly the mail');
  await click(p,'Loop’s note');
  await expect(p.getByRole('heading',{name:'Paper Moon Island'})).toBeVisible();
}
async function backup(p: Page) {
  await click(p,'My island');
  await click(p,'Grown-ups');
  await click(p,'Data and report');
}

test('read one note again, find the missed detail, and follow both of Pip’s maps to the same bridge', async ({ page }) => {
  await onboard(page);
  await page.evaluate(() => {
    // Exercise the actual utterance callbacks without depending on installed voices.
    const sentences: string[] = [];
    Object.assign(window, { sentences });
    speechSynthesis.speak = u => {
      sentences.push(u.text);
      u.dispatchEvent(new Event('start'));
    };
    speechSynthesis.cancel = () => { sentences.length = 0; };
  });
  const spoken = () => page.evaluate(() => (window as Window & { sentences?: string[] }).sentences);
  await click(page,'Ripple Island');
  await click(page,/Read Skip the seal’s note/);
  expect(await spoken()).toEqual(['Skip the seal says, A shell hangs at the front.']);
  await expect(button(page,/Stop reading Skip/)).toHaveAttribute('data-speaking','true');
  await click(page,'Leaf sail, feather');
  await expect(page.getByRole('status')).toContainText('Check Skip the seal’s note');
  await click(page,'Cloth sail, shell');
  await expect(page.getByRole('status')).toContainText('Check Pip’s note');
  await click(page,'Leaf sail, shell');
  await click(page,/^Echo cave/);
  await click(page,'Hop to pad 7');
  await click(page,'Hop to the reed band');
  await click(page,'Hop to pad 5');
  await click(page,'A song for Pip');
  await click(page,'Cloth sail, shell');
  await click(page,/^Reed band/);
  await click(page,'Hop to pad 5');
  await click(page,'Turn the map');
  await expect(page.locator('.moon-welcome')).toContainText('spout');
  await click(page,/Leaf.*dry/);
  await click(page,'Try 4 bats');
  await click(page,'Read to me');
  expect((await spoken())?.[0]).toBe('One bat has no hook. Try fewer bats.');
  await click(page,'Count with me');
  await click(page,'Back to Ripple Island');
  await expect(button(page,'Turn the map')).toBeFocused();
  await click(page,'Hop to Echo cave');
  await click(page,'Hop to pad 7');
  await click(page,'Turn the map');
  await expect(page.locator('.moon-welcome')).toContainText('tail');
  await expect(button(page,'Try 4 bats')).toHaveAttribute('aria-pressed','true');
  await expect(button(page,'Hide counting')).toBeVisible();
  await click(page,'Try 3 bats');
  await click(page,'2 bats');
  await page.goBack();
  await expect(button(page,'Turn the map')).toBeFocused();
  await click(page,'A light with wings');
  await click(page,'Leaf sail, shell');
  await click(page,'My scenes · 4');
  await click(page,/A song for Pip.*Reed band/);
  await click(page,'Turn the map');
  await expect(page.getByRole('status')).toContainText('2 flowers open');
  await page.goBack();
  await expect(page.locator('.pond-letter')).toContainText('Up goes a spout');
  await click(page,'Back to my trip');
  await expect(button(page,'Leaf sail, shell')).toHaveAttribute('aria-pressed','true');
});

test('each painted arch is a target and every wave count has its own visible, quiet outcome', async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width:1093,height:544 });
  await onboard(page);
  await setSettings(page,{ motion:'off', sound:false, pictures:false });
  await page.reload();
  await click(page,'Fly the mail');
  await click(page,'Add one');
  await click(page,'Loop’s note');
  const stage = page.locator('.moon-play canvas');
  const pixels = () => stage.evaluate(el => (el as HTMLCanvasElement).toDataURL());
  const tap = async (index: number) => {
    await stage.scrollIntoViewIfNeeded();
    const rect = (await stage.boundingBox())!;
    const x = rect.x + rect.width * (index+.5)/3, y = rect.y + rect.height * .62;
    if (isMobile) await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
  };
  await axe(page,'Loop’s sign');
  await tap(1);
  await expect(page.getByRole('status')).toContainText('Rain can soak');
  await tap(0);
  await click(page,'Try 2 bats');
  await expect(page.getByRole('status')).toContainText('One hook is empty');
  await click(page,'Try 4 bats');
  await expect(page.getByRole('status')).toContainText('One bat has no hook');
  await click(page,'Count with me');
  await expect(page.locator('.moon-note')).toContainText('1, 2, 3');
  await expect(button(page,'Try 8 bats')).toBeInViewport({ratio:1});
  await axe(page,'Empty hooks and extra bats');
  await click(page,'Take my bats down');
  for (const [spot,n,ending,word] of [
    [0,3,'garden','flower'], [2,4,'twin','ring'], [1,2,'whale','splash'], [2,5,'light the waves','star'],
  ] as const) {
    if (word === 'splash') {
      await click(page,'Visit Sea bridge');
      await tap(0);
      await expect(page.getByRole('status')).toContainText('Find the word dry');
    } else if (word !== 'flower') await click(page,'Choose another arch');
    if (word !== 'flower') await tap(spot);
    await click(page,'Try ' + n + ' bats');
    await expect(page.locator('.moon-note')).toContainText(ending);
    const frames = new Set([await pixels()]);
    for (let amount=n; amount>0; amount--) {
      await click(page, amount + (amount===1 ? ' bat' : ' bats'));
      await expect(page.getByRole('status')).toContainText(amount + ' ' + word);
      frames.add(await pixels());
    }
    expect(frames.size).toBe(n+1);
  }
  const last = await pixels();
  await click(page,'Wave again');
  expect((await pixels()) === last).toBe(true);
  await click(page,'My shows · 4');
  await expect(page.locator('.pond-card')).toHaveCount(4);
  await click(page,/Pond bridge.*Leaf arch/);
  await click(page,'3 bats');
  await click(page,'Back to my bridge');
  await expect(page.getByRole('status')).toContainText('1 star shines');
  await click(page,'Back to Fly the mail');
  await expect(button(page,'Loop’s note')).toBeFocused();
  await expect(page.getByText('1 lamp',{exact:true})).toBeVisible();
});

test('opening a note without moving leaves room for a backup, and reimport keeps a more recent attempt', async ({ page, browser }) => {
  test.setTimeout(90000);
  await onboard(page);
  await letter(page);
  await click(page,/Leaf.*dry/);
  await holdBookmarkWrites(page);
  await click(page,'Try 3 bats');
  await click(page,'Visit Sea bridge');
  await click(page,/Shell.*dry/);
  await click(page,'Try 2 bats');
  await click(page,'2 bats');
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('ltf.moon.wayfinder.')).length)).toBeGreaterThanOrEqual(5);
  await page.reload();
  await letter(page);
  await expect(page.getByRole('status')).toContainText('2 splashes');
  await backup(page);
  const [file] = await Promise.all([page.waitForEvent('download'), click(page,'Download game backup')]);
  const other = await browser.newPage();
  try {
    await quiet({page:other});
    await onboard(other);
    await letter(other);
    for (let pass=0;pass<2;pass++) {
      await backup(other);
      await other.getByLabel('Import a Learning to Fly file').setInputFiles(await file.path());
      await click(other,'Import for Tester');
      await expect(other.getByText(/Restored missing progress/)).toBeVisible();
      await other.reload();
      await letter(other);
      if (!pass) {
        await expect(other.getByRole('status')).toContainText('2 splashes');
        await expect(button(other,'My shows · 2')).toBeVisible();
        await click(other,'Choose another arch');
        await click(other,/Moon.*dry/);
        await click(other,'Try 5 bats');
        await click(other,'Visit Pond bridge');
        await click(other,/Moon.*dry/);
        await click(other,'Try 8 bats');
        await click(other,'Count with me');
      }
    }
    await expect(button(other,'My shows · 3')).toBeVisible();
    await expect(button(other,'Try 8 bats')).toHaveAttribute('aria-pressed','true');
    await expect(other.getByRole('status')).toContainText('4 bats have no hook');
    await expect(button(other,'Hide counting')).toBeVisible();
    await click(other,'Today');
    await other.goBack();
    await expect(button(other,'Try 8 bats')).toBeFocused();
  } finally { await other.close(); }
});

test('a short screen keeps the keyboard choices reachable and a reduced-motion replay still', async ({ page,isMobile }) => {
  await page.setViewportSize(isMobile ? {width:568,height:320} : {width:683,height:340});
  await onboard(page);
  await letter(page);
  const moving = () => page.locator('.moon-play canvas').evaluate(async el => {
    const frame = () => (el as HTMLCanvasElement).toDataURL();
    const before = frame();
    await new Promise(resolve => setTimeout(resolve,260));
    return before !== frame();
  });
  await click(page,/Moon.*dry/);
  expect(await moving()).toBe(true);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('html')).toHaveAttribute('data-motion','reduced');
  await click(page,'Count with me');
  await expect(button(page,'Try 8 bats')).toBeInViewport({ratio:1});
  await button(page,'Try 8 bats').press('Enter');
  await expect(button(page,'Try 8 bats')).toBeFocused();
  await expect(button(page,'Try 8 bats')).toBeInViewport({ratio:1});
  await click(page,'Try 4 bats');
  await click(page,'4 bats');
  expect(await moving()).toBe(false);
  await click(page,'Wave again');
  await expect(page.locator('.moon-play canvas')).toBeInViewport({ratio:.99});
});
