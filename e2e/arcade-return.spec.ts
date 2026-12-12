import { expect, test, type Page } from '@playwright/test';
import { onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);

async function largeType(page: Page, hasTouch: boolean, width: number, height: number) {
  await onboard(page);
  await setSettings(page, { size: 4, font: 'lexend', spacing: 'wide', motion: 'off' });
  await page.setViewportSize({ width, height });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const press = (name: string) => hasTouch ? button(name).tap() : button(name).click();
  return { button, press };
}

test('leaving the arcade in My builds keeps the island control in view on a short screen', async ({ page, hasTouch }) => {
  const { button, press } = await largeType(page, hasTouch, 568, 320);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open('wayfinder');
      request.onsuccess = () => resolve(request.result);
    });
    const tx = db.transaction('events', 'readwrite');
    for (const [i, piece] of ['house', 'garden'].entries()) {
      tx.objectStore('events').put({ id: piece, ts: Date.now() + i, type: 'world', piece, x: 3 + 4 * i, y: 5 });
    }
    await new Promise<void>(resolve => { tx.oncomplete = () => resolve(); });
    db.close();
  });
  await page.reload();
  await press('My builds');
  await press('Fly my route');
  await press('Next stop');
  await press('Close place');
  const garden = page.locator('.build[data-kind="garden"]');
  await expect(garden).toBeFocused();
  await expect(garden).toBeInViewport({ ratio: 1 });
  await press('Pixel arcade');
  await expect(button('Play Pocket Post')).toBeInViewport({ ratio: 1 });
  await press('Back to Home Island');
  await expect(button('My builds')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('Pixel arcade')).toBeFocused();
  await expect(button('Pixel arcade')).toBeInViewport({ ratio: 1 });
});

test('Back from Today returns to the exact trail or to All games if the player left it', async ({ page, hasTouch }) => {
  const { button, press } = await largeType(page, hasTouch, 320, 568);
  await page.reload();
  await press('Pixel arcade');
  await expect(button('Play Pocket Post')).toBeInViewport({ ratio: 1 });
  await press('Play Cloud Hop');
  await press('Hop 3 right');
  await press('Turn');
  await press('Hop 1 left');
  const meter = page.locator('.pixel-meter');
  await expect(meter).toContainText('1 of 3');
  await press('Today');
  await expect(button('Today')).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(meter).toContainText('1 of 3');
  await expect(page.getByText('On 3, facing left.')).toBeVisible();
  await expect(button('All games')).toBeInViewport({ ratio: 1 });
  await press('All games');
  await press('Today');
  await expect(button('Today')).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(button('Continue Cloud Hop')).toBeVisible();
  await expect(meter).toHaveCount(0);
});
