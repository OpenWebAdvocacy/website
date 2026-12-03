import {expect, test} from '@playwright/test';

test('the four-digit day roll fits the final number, including its comma', async ({page}) => {
  await page.clock.install({time: new Date('2026-12-01T22:59:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T23:00:00Z')); // Midnight in Brussels.
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.clock.runFor(600);

  const number = page.locator('.campaign-banner__number');
  const dial = number.locator('.campaign-banner__dial');
  await expect(number.locator('.campaign-banner__count')).toHaveText('1,000');
  await expect(dial.locator('.campaign-banner__wheel')).toHaveCount(5);
  await expect(dial.locator('.campaign-banner__wheel').nth(1)).toHaveText(',');
  const width = (await number.boundingBox()).width;
  const wheelsWidth = await dial.evaluate(element =>
    Array.from(element.children).reduce((sum, wheel) => sum + wheel.getBoundingClientRect().width, 0)
  );
  expect(Math.abs(wheelsWidth - width)).toBeLessThan(1);

  await page.clock.fastForward(3500);
  await expect(dial).toHaveCount(0);
  await expect(number).toHaveText('1,000');
});

test.describe('the initial letter banner', () => {
  test.use({javaScriptEnabled: false});

  test('renders the complete reading banner without JavaScript', async ({page}) => {
    await page.goto('/');
    const banner = page.locator('.campaign-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toHaveClass(/campaign-banner--expired/);
    await expect(banner.locator('.campaign-banner__title')).toHaveText('READ THE OPEN LETTER ASKING THE EU FOR REAL BROWSER COMPETITION ON iOS');
    await expect(banner).toHaveAccessibleName('READ THE OPEN LETTER ASKING THE EU FOR REAL BROWSER COMPETITION ON iOS');
    await expect(banner.getByRole('link', {name: 'Read the Letter'})).toBeVisible();
    await expect(banner.locator('.campaign-banner__elapsed')).toBeVisible();
    await expect(banner.locator('.campaign-banner__count')).toHaveText('0');
    await expect(banner.locator('.campaign-banner__deadline, .campaign-banner__clock, .campaign-banner__sign-icon')).toHaveCount(0);
  });
});
