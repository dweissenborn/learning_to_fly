import { expect, test, type Locator } from '@playwright/test';
import { onboard, quiet, setSettings } from '../../../e2e/helpers';

test.beforeEach(quiet);

// Check the rendered position before Playwright can scroll a button into view.
async function inReach(target: Locator) {
  await expect.poll(() => target.evaluate(el => {
    const r = el.getClientRects()[0];
    return !!r && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  })).toBe(true);
}

test('a chapter clue leads back to an answer and the explanation precedes Next', async ({ page, hasTouch }) => {
  await onboard(page);
  await setSettings(page, { size: 4, font: 'lexend', spacing: 'wide', motion: 'off' });
  await page.reload();
  await page.setViewportSize(hasTouch ? { width: 320, height: 568 } : { width: 683, height: 340 });
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const press = (target: Locator) => hasTouch ? target.tap() : target.click();
  await press(button('Grown-ups'));
  await press(button('Settings'));
  await page.getByText('Story: a chapter book with choices').click();
  await press(button('Back to the island'));
  await press(button('Story'));
  await press(button('Start chapter 1'));
  for (let pageNumber = 0; pageNumber < 3; pageNumber++) await press(button(/^Next/));

  await press(button(/^Saturn looked/));
  await inReach(page.locator('.feedback .hl'));
  await inReach(button('Back to answers'));
  await press(button('Back to answers'));
  const answer = button(/^The air was still/);
  await inReach(answer);
  await press(answer);
  await inReach(page.getByText('You found it with the clue.'));
  await inReach(button(/^Next/));
  await press(button(/^Next/));
  await expect(page.getByText('What was this chapter mostly about?')).toBeVisible();
});
