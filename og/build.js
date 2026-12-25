// Rebuilds og-image.png from og/preview.html. Needs Playwright with Chromium, and network access for Google Fonts.
//   node og/build.js
// Afterwards, raise the ?v= number on og:image and twitter:image in index.html so LinkedIn and others fetch the new picture.
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const browser = await chromium.launch({ proxy });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('file://' + path.join(__dirname, 'preview.html'));
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check('700 82px Archivo') && document.body.scrollHeight <= 630 && [...document.images].every(i => i.naturalWidth));
  if (!ok) { await browser.close(); throw new Error('Font or avatar missing, or content is taller than 630px; og-image.png not written.'); }
  await page.screenshot({ path: path.join(__dirname, '..', 'og-image.png') });
  await browser.close();
  console.log('Wrote og-image.png');
})().catch(e => { console.error(e.message); process.exit(1); });
