import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const widths = [375, 768, 1280, 1536];
const outputDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'screens');
const server = await createServer({
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
});
let browser;

try {
  await mkdir(outputDirectory, { recursive: true });
  await server.listen();
  browser = await chromium.launch();
  const baseUrl = 'http://127.0.0.1:4173';

  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const capture = async (name, fullPage = true) => {
      const path = join(outputDirectory, `${name}-${width}.png`);
      await page.locator('body').evaluate((element) => element.scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(100);
      await page.screenshot({ path, fullPage, animations: 'disabled' });
      process.stdout.write(`${path}\n`);
    };

    await page.goto(baseUrl);
    await page.locator('.landing-product-frame').waitFor({ state: 'visible' });
    await page.waitForTimeout(2800);
    await capture('landing');

    await page.goto(`${baseUrl}/app`);
    await page.getByRole('heading', { name: 'Start a brief' }).waitFor({ state: 'visible' });
    await capture('app-new-brief');

    const aiSwitch = page.getByRole('switch', { name: 'Use AI check' });
    if (await aiSwitch.isChecked()) await aiSwitch.click();
    await page.getByRole('button', { name: 'Vague: Bakery website' }).click();
    await page.getByRole('button', { name: 'Review request' }).click();
    await page.getByRole('heading', { name: 'Request review' }).waitFor({ state: 'visible' });
    await capture('app-review');

    await page.getByRole('tab', { name: 'Questions' }).click();
    await capture('app-questions');

    await page.getByRole('tab', { name: 'Brief & handoff' }).click();
    await page.getByRole('group', { name: 'Handoff views' }).getByRole('button', { name: 'Alignment Pack' }).click();
    await capture('app-alignment-pack');

    await page.getByRole('button', { name: /Insights/ }).click();
    await page.getByRole('dialog', { name: 'Insights' }).waitFor({ state: 'visible' });
    await capture('app-insights', false);

    await page.goto(`${baseUrl}/accuracy`);
    await page.getByRole('heading', { name: 'Measured accuracy' }).waitFor({ state: 'visible' });
    await capture('accuracy');
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  await server.close();
}
