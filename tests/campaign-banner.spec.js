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

test('the last-call clock switches to reading the letter at the deadline', async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-01T23:59:58.370Z'));
  await page.goto('/');
  const banner = page.locator('.campaign-banner');
  await expect(banner.locator('.campaign-banner__deadline')).toBeVisible();
  await expect(banner.getByRole('link', {name: 'SIGN LETTER'})).toBeVisible();
  await expect(banner).toContainText('Last call for signatures. Signing closes:');
  await expect(banner.getByRole('timer')).toHaveText('32:00:01.63');
  await expect(banner.getByRole('timer')).toHaveAccessibleName(/32 hours 0 minutes 1 second/);
  await page.clock.setFixedTime(new Date('2026-12-03T07:59:59.990Z'));
  await expect(banner.getByRole('timer')).toHaveText('00:00:00.01');
  await page.clock.setFixedTime(new Date('2026-12-03T08:00:00Z'));
  await expect(banner).toBeVisible();
  await expect(banner.locator('.campaign-banner__title')).toHaveText('READ THE OPEN LETTER ASKING THE EU FOR REAL BROWSER COMPETITION ON iOS');
  await expect(banner).toHaveAccessibleName('READ THE OPEN LETTER ASKING THE EU FOR REAL BROWSER COMPETITION ON iOS');
  await expect(banner.locator('.campaign-banner__deadline')).toBeHidden();
  await expect(banner.locator('.campaign-banner__clock')).toBeHidden();
  await expect(banner.getByRole('link', {name: 'Read the Letter'})).toBeVisible();
  await expect(banner.locator('.campaign-banner__sign-icon')).toBeHidden();
  await expect(banner.locator('.campaign-banner__elapsed')).toBeVisible();
  await page.reload();
  await expect(banner).toBeVisible();
  await expect(banner.getByRole('link', {name: 'Read the Letter'})).toBeVisible();
  await expect(banner.locator('.campaign-banner__deadline')).toBeHidden();
  await expect(banner.locator('.campaign-banner__clock')).toBeHidden();
});
