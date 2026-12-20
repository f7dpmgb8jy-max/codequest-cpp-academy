// Renderar app-ikonerna (PNG) från icons/icon.svg med den förinstallerade Chromium.
// Körs manuellt: node scripts/make-icons.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/icons/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(size, file, { maskable = false, square = false } = {}) {
  await page.setViewportSize({ width: size, height: size });
  const inner = maskable ? svg.replace('rx="96"', 'rx="0"').replace('<svg ', '<svg style="transform:scale(0.8)" ') : square ? svg.replace('rx="96"', 'rx="0"') : svg;
  await page.setContent(`<html><body style="margin:0;background:${maskable || square ? '#1b2230' : 'transparent'};display:grid;place-items:center;width:${size}px;height:${size}px">${inner.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: new URL(`../public/icons/${file}`, import.meta.url).pathname, omitBackground: !(maskable || square) });
}
await render(192, 'icon-192.png');
await render(512, 'icon-512.png');
await render(512, 'icon-maskable-512.png', { maskable: true });
await render(180, 'apple-touch-icon.png', { square: true });
await browser.close();
console.log('ikoner klara');
