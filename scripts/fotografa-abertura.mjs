/**
 * Fotografa a cena 3D da abertura. Refaça quando o David, os bonecos, o palco ou
 * o enquadramento mudarem. Precisa do ffmpeg e do Playwright com o Chromium:
 *
 *   npm run dev                                             # em outro terminal
 *   node scripts/fotografa-abertura.mjs http://localhost:8080
 *
 * Grava em public/media/3d/ as fotos que seguram o lugar da cena enquanto ela
 * carrega (abertura-claro.webp, abertura-escuro.webp e as versões -celular), e
 * public/media/og-card.jpg, o cartão de compartilhamento.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');

const base = process.argv[2] ?? 'http://localhost:8080';
const folder = mkdtempSync(join(tmpdir(), 'abertura-'));
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const HIDE = 'header, .portal-scene, .stage-hint { display: none !important } .stage-still { visibility: hidden }';
const ONLY_SCENE = `${HIDE} .hero-text { display: none !important } .stage::before { display: none }
  html, body, #root * { background: transparent !important }`;

/** `later` é quanto a cena avança, em segundos, antes da foto. */
const shoot = async ({ viewport, dpr, colorScheme, css, later = 0, sceneOnly = false, file }) => {
  const page = await browser.newPage({ viewport, colorScheme, deviceScaleFactor: dpr });
  await page.addInitScript(() => {
    // A cena não anda sozinha: quem marca o tempo é este script.
    window.requestAnimationFrame = () => 0;
    // Sorteio apertado: todos piscam perto dos 2,5 s, longe da hora das fotos.
    const random = Math.random;
    Math.random = () => 0.45 + random() * 0.1;
  });
  await page.route((url) => url.origin !== new URL(base).origin, (route) => route.abort());
  await page.goto(base);
  await page.addStyleTag({ content: css });
  await page.waitForFunction(() => document.querySelector('.stage')?.dataset.mode === 'vivo', null, { polling: 200 });
  await page.waitForTimeout(1200);
  const clip = await page.evaluate((seconds) => {
    window.__stage.advance(seconds);
    window.__stage.render();
    const { x, y, width, height } = document.querySelector('.stage-still').getBoundingClientRect();
    return { x, y, width, height };
  }, later);
  await page.waitForTimeout(200);
  const path = join(folder, file);
  await page.screenshot(sceneOnly ? { path, clip, omitBackground: true } : { path });
  await page.close();
  return path;
};

const still = async (name, size, options) => {
  const path = await shoot({ ...options, css: ONLY_SCENE, sceneOnly: true, file: `${name}.png` });
  ffmpeg('-i', path, '-vf', `scale=${size}:flags=lanczos`, '-quality', '82', `public/media/3d/${name}.webp`);
};
const wide = { viewport: { width: 1440, height: 900 }, dpr: 2 };
const phone = { viewport: { width: 390, height: 844 }, dpr: 3 };

const card = async () => {
  const css = `${HIDE} .hero { height: 693px !important } .hero-text > :last-child { display: none !important }
    .headline { font-size: 76px !important }`;
  // Aos 3 s ele está acenando.
  const path = await shoot({ viewport: { width: 1320, height: 693 }, dpr: 2, colorScheme: 'dark', css, later: 2.7, file: 'card.png' });
  ffmpeg('-i', path, '-vf', 'scale=1200:630:flags=lanczos', '-q:v', '3', 'public/media/og-card.jpg');
};

await Promise.all([
  still('abertura-claro', '1280:1200', { ...wide, colorScheme: 'light' }),
  still('abertura-escuro', '1280:1200', { ...wide, colorScheme: 'dark' }),
  still('abertura-claro-celular', '896:1160', { ...phone, colorScheme: 'light' }),
  still('abertura-escuro-celular', '896:1160', { ...phone, colorScheme: 'dark' }),
  card(),
]);
await browser.close();
rmSync(folder, { recursive: true });
