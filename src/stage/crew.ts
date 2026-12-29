import * as THREE from 'three';
import { studio } from './lights';
import { loadModel } from './models';
import { Puppet } from './puppet';

/** O desenho ocupa mais que a imagem, para o braço ou a asa não serem cortados. */
export const BLEED = 1.3;

interface Member {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  /** O cartão, que chama a atenção do boneco quando é apontado. */
  card: HTMLElement;
  puppet?: Puppet;
  /** Centro e metade do lado do quadrado que a imagem parada recorta. */
  crop?: { x: number; y: number; half: number };
  size: number;
  shown: boolean;
}

/**
 * Os bonecos dos cartões, vivos. Um desenhista só, fora da tela, faz um de cada
 * vez e copia para o canvas de cada cartão; quem está fora da tela não gasta nada.
 */
export const createCrew = async (canvases: HTMLCanvasElement[]) => {
  const model = await loadModel('bonecos');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(1);
  const { scene, environment } = studio(renderer);

  // A mesma câmera das imagens paradas (scripts/3d/toys_render.py).
  const camera = new THREE.PerspectiveCamera(24.8, 1, 0.1, 40);
  camera.position.set(1.5, 2.9, 9.2);
  camera.lookAt(0.08, 1.18, 0);
  camera.updateMatrixWorld();

  const members: Member[] = canvases.map((canvas) => ({
    canvas,
    context: canvas.getContext('2d')!,
    card: canvas.closest<HTMLElement>('.scene') ?? canvas,
    size: 0,
    shown: false,
  }));
  const visible = new Set<Member>();
  let side = 0;

  const wake = (member: Member) => {
    const puppet = new Puppet(member.canvas.dataset.toy!, model);
    puppet.root.position.y = 1.05;
    puppet.root.updateMatrixWorld(true);
    camera.clearViewOffset();
    // O contorno do boneco parado na câmera: é ele que encaixa com a imagem.
    const min = new THREE.Vector2(Infinity, Infinity);
    const max = new THREE.Vector2(-Infinity, -Infinity);
    const point = new THREE.Vector3();
    puppet.root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const spots = object.geometry.getAttribute('position');
      for (let i = 0; i < spots.count; i += 2) {
        point.fromBufferAttribute(spots, i).applyMatrix4(object.matrixWorld).project(camera);
        min.min(point as unknown as THREE.Vector2);
        max.max(point as unknown as THREE.Vector2);
      }
    });
    const half = (Math.max(max.x - min.x, max.y - min.y) / 2) * 1.04;
    member.puppet = puppet;
    // Centrado na largura e apoiado embaixo, como faz o pack.py.
    member.crop = { x: (min.x + max.x) / 2, y: min.y - half * 0.04 + half, half };
  };

  const fit = (member: Member) => {
    const size = Math.round(member.canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
    if (!size || size === member.size) return;
    member.size = member.canvas.width = member.canvas.height = size;
    if (size > side) {
      side = size;
      renderer.setSize(side, side, false);
    }
  };

  // --- ponteiro ---
  const pointer = new THREE.Vector2();
  let lastMove = -1e5;
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    pointer.set(event.clientX, event.clientY);
    lastMove = performance.now();
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const paint = (member: Member, dt: number, now: number) => {
    if (!member.puppet) wake(member);
    fit(member);
    const { puppet, crop, canvas, context, size } = member;
    if (!puppet || !crop || !size) return;

    const box = canvas.getBoundingClientRect();
    const idle = now - lastMove > 4000;
    const phase = puppet.slug.length;
    const x = idle ? Math.sin(now / 4300 + phase) * 0.5 : (pointer.x - box.left - box.width / 2) / (window.innerWidth * 0.32);
    const y = idle ? Math.sin(now / 3200 + phase * 2) * 0.25 : (box.top + box.height / 2 - pointer.y) / (window.innerHeight * 0.45);
    puppet.update(dt, x, y, member.card.matches(':hover') || 'lit' in member.card.dataset);

    const reach = crop.half * BLEED;
    camera.setViewOffset(2, 2, 1 + crop.x - reach, 1 - crop.y - reach, reach * 2, reach * 2);
    renderer.setViewport(0, 0, size, size);
    renderer.setScissor(0, 0, size, size);
    renderer.setScissorTest(true);
    scene.add(puppet.root);
    renderer.render(scene, camera);
    scene.remove(puppet.root);
    context.clearRect(0, 0, size, size);
    context.drawImage(renderer.domElement, 0, side - size, size, size, 0, 0, size, size);
    if (!member.shown) {
      member.shown = true;
      canvas.dataset.on = 'sim';
    }
  };

  // --- quadro a quadro ---
  let frame = 0;
  let before = 0;
  let count = 0;
  let pace = 1 / 60;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const waiting = new Map<Member, number>();
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const raw = Math.min(0.25, (now - before) / 1000);
    before = now;
    pace += (raw - pace) * 0.05;
    count += 1;
    // No celular e em aparelho apertado, cada boneco é desenhado em um quadro sim, outro não.
    const turns = touch || pace > 1 / 45 ? 2 : 1;
    let index = 0;
    visible.forEach((member) => {
      const dt = (waiting.get(member) ?? 0) + raw;
      index += 1;
      if ((index + count) % turns) {
        waiting.set(member, dt);
        return;
      }
      waiting.set(member, 0);
      paint(member, Math.min(dt, 1 / 15), now);
    });
  };
  const run = () => {
    const on = visible.size > 0 && !document.hidden;
    if (on && !frame) {
      before = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!on && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const member = members.find((item) => item.canvas === entry.target)!;
        if (entry.isIntersecting) visible.add(member);
        else visible.delete(member);
      }
      run();
    },
    { rootMargin: '80px 0px' },
  );
  canvases.forEach((canvas) => seen.observe(canvas));
  document.addEventListener('visibilitychange', run);

  return () => {
    seen.disconnect();
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', run);
    window.removeEventListener('pointermove', onMove);
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvases.forEach((canvas) => delete canvas.dataset.on);
  };
};
