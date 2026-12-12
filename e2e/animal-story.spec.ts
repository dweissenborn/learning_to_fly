import { expect, test } from '@playwright/test';
import { axe, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);

test('Milo keeps the count across Today and saves each ending in the sketchbook', async ({ page, hasTouch }) => {
  const press = (name: string | RegExp) => {
    const button = page.getByRole('button', { name, exact: typeof name === 'string' });
    return hasTouch ? button.tap() : button.click();
  };
  const hint = page.getByRole('status');
  const number = page.getByRole('slider', { name: 'Your number' });
  await onboard(page);
  await setSettings(page, { motion: 'off' });
  await page.reload();
  await press(/^Meet Milo/);
  await expect(page.getByText('What does Milo have?')).toBeVisible();
  await press('A stick');
  await expect(hint).toContainText('Who floats by?');
  await expect(hint).toBeInViewport();
  await axe(page, 'Milo reading hint');

  await press('A shell');
  await press('Choose 2');
  await expect(hint).toContainText('Try a bigger number');
  await press('Count with me');
  await press('One more');
  await press('Today');
  await press('My island');
  await press(/^Continue with Milo/);
  await expect(number).toHaveValue('3');
  await expect(hint).toContainText('Right to 3');
  await axe(page, 'Milo counting');
  await press('Choose 3');
  await press('Tap back');
  await expect(page.getByText(/dock sounds like a drum/)).toBeVisible();
  await press('Try the other ending');
  await press('Wave hello');
  await expect(page.getByText(/three little waves/)).toBeVisible();

  await press('Next clue');
  await press('By the rocks');
  await press('One less');
  await press('One less');
  await press('Choose 4');
  await press('Play with your fingers');
  await press('Try the other ending');
  await press('Tell a joke');
  await press('Back to Home Island');
  await page.reload();
  await press(/^Visit Milo/);
  await press(/My sketchbook · 4/);
  await expect(page.getByRole('group', { name: 'My sketches' }).getByRole('button')).toHaveCount(4);
  await press('Tap back');
  await expect(page.getByText(/dock sounds like a drum/)).toBeVisible();
  await expect(page.locator('.field-note .sketch-pop').first()).toHaveCSS('animation-name', 'none');
  await axe(page, 'Milo sketchbook');
  await press('Back to the story');
  await expect(page.getByText(/The boat was tied up!/)).toBeVisible();
});
