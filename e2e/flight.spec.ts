import { expect, test, type Page } from '@playwright/test';
import { axe, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('the mail pilot can try a different port, detour into Today and return with cargo intact', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Pilot check-in' })).toBeVisible();
  await axe(page, 'pilot check-in');
  await onboard(page);
  await button(page, 'Fly the mail').click();
  await axe(page, 'airmail');
  await button(page, 'Add one').click();
  await button(page, 'Treehouse').click();
  await expect(page.getByRole('status')).toContainText('branches');
  await button(page, 'Lighthouse').click();
  await expect(page.getByRole('status')).toContainText('Pack a few more');
  await button(page, 'Today').click();
  const position = () => page.locator('.air-pilot').evaluate(el => parseFloat((el as HTMLElement).style.left));
  const initial = await position();
  await button(page, 'My day').click();
  await expect.poll(position).toBeGreaterThan(initial);
  await button(page, 'My island').click();
  await page.reload();
  await button(page, 'Fly the mail').click();
  await expect(page.getByText('1 lamp', { exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Right stop! Pack a few more');
  await expect(button(page, 'Lighthouse')).toHaveClass(/selected/);
  for (let n = 0; n < 3; n++) await button(page, 'Add one').click();
  await button(page, 'Lighthouse').click();
  await expect(page.getByRole('status')).toContainText('Take some out');
  await button(page, 'Take one out').click();
  await button(page, 'Lighthouse').click();
  await expect(page.getByRole('heading', { name: 'Delivered to the Lighthouse!' })).toBeVisible();
  await axe(page, 'mail arrived');
  await button(page, 'My island').click();
  await expect(page.getByRole('img', { name: 'Mail delivered to Lighthouse' })).toBeVisible();
  await page.getByRole('button', { name: /Tell about today/ }).click();
  await expect(page.getByRole('group', { name: 'Parts of your day' })).toBeVisible();
  await expect.poll(position).toBeGreaterThan(initial);
});

test('all eight day and night letters work with motion off and the island remembers its lights', async ({ page }) => {
  await onboard(page);
  await setSettings(page, { motion: 'off', theme: 'contrast', size: 4 });
  await page.reload();
  await button(page, 'Fly the mail').click();
  for (const [i, [port, count]] of ([
    ['Lighthouse', 3], ['Treehouse', 3], ['Dock', 4], ['Star dome', 2],
    ['Dock', 5], ['Lighthouse', 4], ['Star dome', 6], ['Treehouse', 2],
  ] as const).entries()) {
    await expect(page.getByRole('heading', { name: i < 4 ? 'Fly the mail' : 'Night flight' })).toBeVisible();
    for (let n = 0; n < count; n++) await button(page, 'Add one').click();
    await button(page, port).click();
    await expect(page.getByRole('heading', { name: 'Delivered to the ' + port + '!' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('.mail-run').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await button(page, i === 3 ? 'Fly at night' : i === 7 ? 'Fly by day' : 'Next letter').click();
    if (i === 3) {
      await expect(page.locator('.seascape.night')).toBeVisible();
      await axe(page, 'night flight, large text');
      await page.reload();
      await expect(page.getByRole('img', { name: /Mail delivered to/ })).toHaveCount(4);
      await expect(page.locator('.seascape.night')).toBeVisible();
      await button(page, 'Fly the mail').click();
    }
  }
  await expect(page.getByRole('heading', { name: 'A light in the fog' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Mail delivered to/ })).toHaveCount(4);
});

test('real flight frames change only with full motion, including the device preference', async ({ page }) => {
  await onboard(page);
  const frames = () => page.locator('.flight-layer canvas').evaluate(async el => {
    const canvas = el as HTMLCanvasElement;
    const snapshot = () => canvas.toDataURL('image/png');
    const a = snapshot();
    await new Promise(resolve => setTimeout(resolve, 210));
    return a !== snapshot();
  });
  await button(page, 'Fly the mail').click();
  await button(page, 'Treehouse').click();
  expect(await frames()).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button(page, 'Lighthouse').click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await page.waitForTimeout(150);
  expect(await frames()).toBe(false);
});
