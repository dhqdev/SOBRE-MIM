/**
 * Filma o sítio 3D para a janela da página inicial (WorldWindow). Refaça quando o
 * sítio mudar de cara. Precisa do ffmpeg e do Playwright com o Chromium:
 *
 *   npm run dev                                        # em outro terminal
 *   node scripts/filma-sitio.mjs http://localhost:8080
 *
 * Grava em public/media/sitio: a paisagem inteira (dia.webp e noite.webp) e o
 * filme da faixa que aparece na janela (janela-dia.mp4 e janela-noite.mp4). Os
 * dois saem da mesma câmera, por isso o filme se encaixa na paisagem.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');

const base = process.argv[2] ?? 'http://localhost:8080';
const target = 'public/media/sitio';
const HOURS = { dia: 13, noite: 21 };
const CAMERA = { pos: [24, 13, 58], look: [33.9, 8.6, 0], fov: 36 };
const STILL = { width: 1920, height: 1080 };
const FILM = { width: 960, height: 384 };
const FPS = 24;
/** 9,4 s: duas balançadas do barco viking, que assim termina onde começou. */
const LOOP = 226;
/** Quadros a mais no fim, que se misturam ao começo para a emenda não aparecer. */
const BLEND = 20;
/** Quanto a câmera passeia para os lados. */
const SWAY = 1.4;
/** Hora do relógio do sítio em que o barco, o chapéu mexicano e o carrossel estão todos girando. */
const START = 4085;

/** No lugar do laço do motor, um quadro de cada vez, na hora e na câmera pedidas. */
const FILMABLE = `kit.time.value = ${START};
window.__film = (dt, o) => {
  kit.time.value += dt;
  const t = kit.time.value;
  state.hour = o.hour;
  kit.ticks.forEach((tick) => tick(t, dt));
  step(dt, t);
  camera.fov = o.fov;
  camera.aspect = canvas.width / canvas.height;
  camera.position.set(...o.pos);
  camera.lookAt(...o.look);
  camera.updateProjectionMatrix();
  kit.particles.update(dt, camera.quaternion);
  sky.update(o.hour, camera.position, t);
  applyNight(kit, 1 - sky.day);
  kit.env.dusk = sky.twilight;
  // os postes acesos e a sombra são os de onde a câmera olha
  lamps.update(t, dt, o.look[0], o.look[2]);
  nextTidy = 0;
  tidy(t, dt);
  grass.mesh.visible = true;
  grass.update(camera);
  sky.aimSun(shadowFocus.set(o.look[0], 0, o.look[2]), SHADOW.reach, SHADOW.size);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  return canvas.toDataURL('image/jpeg', 0.96);
};
const loop = () => {
  return;`;

const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const open = async (viewport, folder) => {
  const page = await browser.newPage({ viewport });
  await page.route(/world\/engine\.ts/, async (route) => {
    const response = await route.fetch();
    const code = await response.text();
    const body = code.replace(/const loop = \(\)\s*=>\s*\{/, FILMABLE);
    if (body === code) throw new Error('Não achei o laço do motor em src/world/engine.ts.');
    await route.fulfill({ response, body });
  });
  await page.goto(`${base}/sitio`);
  await page.waitForFunction(() => window.__film && window.__sitio);
  const shoot = async (dt, options, file) => {
    const image = await page.evaluate(([step, o]) => window.__film(step, o), [dt, options]);
    if (file) writeFileSync(join(folder, file), Buffer.from(image.split(',')[1], 'base64'));
  };
  // Um segundo de mundo antes de gravar, para tudo já estar em movimento.
  const warmUp = async (options) => {
    for (let index = 0; index < 20; index++) await shoot(0.05, options);
  };
  return { page, shoot, warmUp };
};

const shootTime = async ([name, hour]) => {
  const folder = mkdtempSync(join(tmpdir(), 'sitio-'));
  const still = await open(STILL, folder);
  await still.warmUp({ ...CAMERA, hour });
  await still.shoot(0, { ...CAMERA, hour }, 'paisagem.jpg');
  await still.page.close();
  ffmpeg('-i', join(folder, 'paisagem.jpg'), '-quality', '70', `${target}/${name}.webp`);

  // O filme tem a mesma largura de vista da paisagem, com menos altura.
  const share = FILM.height / FILM.width / (STILL.height / STILL.width);
  const half = (CAMERA.fov * Math.PI) / 360;
  const camera = { ...CAMERA, hour, fov: (Math.atan(Math.tan(half) * share) * 360) / Math.PI };
  const film = await open(FILM, folder);
  await film.warmUp(camera);
  for (let index = 0; index < LOOP + BLEND; index++) {
    const [x, y, z] = CAMERA.pos;
    const pos = [x + Math.sin((2 * Math.PI * index) / LOOP) * SWAY, y, z];
    await film.shoot(1 / FPS, { ...camera, pos }, `${String(index).padStart(4, '0')}.jpg`);
  }
  await film.page.close();

  const frames = ['-framerate', String(FPS)];
  const input = join(folder, '%04d.jpg');
  const fade = `xfade=transition=fade:duration=${BLEND / FPS}:offset=${(LOOP - BLEND) / FPS}`;
  ffmpeg(
    ...[...frames, '-start_number', String(BLEND), '-i', input],
    ...[...frames, '-t', String(BLEND / FPS), '-i', input],
    ...['-filter_complex', `[0]settb=1/${FPS}[a];[1]settb=1/${FPS}[b];[a][b]${fade},format=yuv420p`],
    ...['-c:v', 'libx264', '-preset', 'veryslow', '-crf', '32', '-movflags', '+faststart'],
    `${target}/janela-${name}.mp4`,
  );
  rmSync(folder, { recursive: true });
  console.log(`${name}: pronto`);
};

await Promise.all(Object.entries(HOURS).map(shootTime));
await browser.close();
