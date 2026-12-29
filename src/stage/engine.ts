import * as THREE from 'three';
import { CAST, ORBIT, type Role } from './cast';
import { studio } from './lights';
import { loadModel } from './models';
import { clamp, damp } from './motion';
import { Person } from './person';
import { Puppet } from './puppet';
import { buildSet, FLOOR } from './set';

export interface StageOptions {
  canvas: HTMLCanvasElement;
  /** Etiqueta com o nome do projeto, que segue o personagem apontado. */
  label: HTMLElement;
  names: Record<string, string>;
  onPick: (slug: string) => void;
  onReady: () => void;
}

interface Toy {
  role: Role;
  /** Lugar dele na cena; o boneco se mexe aqui dentro. */
  anchor: THREE.Group;
  puppet: Puppet;
  phase: number;
  spin: number;
  /** Distância do centro dele até os pés, no tamanho 1. */
  feet: number;
  /** Ângulo no arco, em radianos; `null` para quem está de pé no palco. */
  angle: number | null;
}

export const createStage = async ({ canvas, label, names, onPick, onReady }: StageOptions) => {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const { scene, key, environment } = studio(renderer);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 8;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 24 });

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80);
  const world = new THREE.Group();
  scene.add(world);
  // A luz acompanha a cena, que não fica no centro da tela.
  world.add(key, key.target);

  let disposed = false;
  let frame = 0;

  const release = () => {
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
    });
    environment.dispose();
    renderer.dispose();
  };

  let models: THREE.Group[];
  try {
    models = await Promise.all([loadModel('david'), loadModel('bonecos')]);
  } catch (error) {
    release();
    throw error;
  }
  // Uma cópia para esta cena; a geometria continua a mesma.
  const office = models[0].clone(true);
  // As peças dele são fechadas: sem desenhar o avesso, somem os pontinhos escuros na pele.
  office.traverse((object) => {
    if (object instanceof THREE.Mesh) (object.material as THREE.Material).side = THREE.FrontSide;
  });

  // --- a mesa e o David ---
  const set = new THREE.Group();
  const person = new Person(office);
  set.add(...['desk', 'laptop', 'mug', 'plant'].map((name) => office.getObjectByName(name)!), person.root);
  const { root: scenery, floor, light: halo } = buildSet(window.matchMedia('(prefers-color-scheme: dark)').matches);
  world.add(set, scenery);

  // --- os personagens dos projetos ---
  const toys: Toy[] = CAST.map((role, index) => {
    const puppet = new Puppet(role.slug, models[1]);
    const anchor = new THREE.Group();
    anchor.add(puppet.root);
    world.add(anchor);
    const feet = -new THREE.Box3().setFromObject(puppet.root).min.y / puppet.root.scale.y;
    puppet.root.scale.setScalar(role.size);
    return { role, anchor, puppet, phase: index * 1.7, spin: 0, feet, angle: null };
  });
  [set, ...toys.map((toy) => toy.anchor)].forEach((group) => group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.receiveShadow = true;
    // Olho, pálpebra e pontinho não fazem sombra que se note.
    object.castShadow = !/_(eye|lid|under|brow|dot)_/.test(object.parent?.name + object.name);
  }));

  // --- enquadramento ---
  let tall = false;
  let scale = 1;
  let pixels = Math.min(window.devicePixelRatio || 1, 2);
  let width = 1;
  let height = 1;

  const layout = () => {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    renderer.setPixelRatio(pixels);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    tall = window.matchMedia('(max-width: 859px)').matches;
    // Quanto da cena precisa caber, em unidades do mundo. A foto (.stage-still, no CSS) repete estas contas.
    const needWide = tall ? 5.3 : 7.7;
    const needHigh = tall ? 7.25 : 7.5;
    // No computador a cena fica entre o texto (até 460 px, ou 42% da tela) e a margem da direita.
    const right = Math.min(width / 2 - 24, 668);
    const usable = tall ? width : Math.min(width - 68 - Math.min(width * 0.42, 460), 772);
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(needHigh / 2 / half, (needWide * (height / usable)) / 2 / half);
    camera.position.set(0, 1.9, distance);
    const perPixel = (2 * half * distance) / height;
    world.position.x = tall ? 0 : (right - usable / 2) * perPixel;
    world.position.y = tall ? -0.66 : -0.58;
    const spread = tall ? 0.82 : 1;
    floor.scale.set(spread, 1, spread);
    scale = perPixel;
    camera.updateProjectionMatrix();
    // O aviso fica escrito na frente do palco (.stage-hint).
    camera.lookAt(0, 0.55, 0);
    world.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    const front = world.localToWorld(new THREE.Vector3(0, FLOOR, 1.75)).project(camera);
    canvas.parentElement?.style.setProperty('--hint-x', `${(((front.x + 1) / 2) * width).toFixed(1)}px`);
    canvas.parentElement?.style.setProperty('--hint-y', `${(((1 - front.y) / 2) * height).toFixed(1)}px`);
    for (const toy of toys) {
      const { role, anchor } = toy;
      const spot = tall ? role.tall : role.wide;
      anchor.visible = spot !== undefined;
      toy.angle = typeof spot === 'number' ? THREE.MathUtils.degToRad(spot) : null;
      if (typeof spot === 'object') anchor.position.set(spot[0], FLOOR + toy.feet * role.size, spot[1]);
    }
  };
  layout();

  // --- ponteiro ---
  const pointer = new THREE.Vector2(0, 0);
  const pixel = new THREE.Vector2(-1e4, -1e4);
  const smooth = new THREE.Vector2(0, 0);
  const ray = new THREE.Raycaster();
  let hovered: Toy | null = null;
  let held: Toy | null = null;
  let moved = 0;
  let lastX = 0;
  let lastMove = -10;
  const clock = new THREE.Clock();
  let now = 0;

  const track = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    pixel.set(event.clientX - box.left, event.clientY - box.top);
    pointer.set(clamp((pixel.x / box.width) * 2 - 1, -1.4, 1.4), clamp(-(pixel.y / box.height) * 2 + 1, -1.4, 1.4));
    lastMove = now;
  };
  const pick = () => {
    if (pixel.x < 0 || pixel.y < 0 || pixel.x > width || pixel.y > height) return null;
    ray.setFromCamera(new THREE.Vector2((pixel.x / width) * 2 - 1, -(pixel.y / height) * 2 + 1), camera);
    let best: Toy | null = null;
    let near = Infinity;
    const center = new THREE.Vector3();
    for (const toy of toys) {
      if (!toy.anchor.visible) continue;
      // Uma esfera em volta basta, e é bem mais leve que testar cada triângulo.
      toy.anchor.getWorldPosition(center);
      const gap = ray.ray.distanceToPoint(center);
      if (gap < toy.role.size * 1.15 && gap < near) {
        near = gap;
        best = toy;
      }
    }
    return best;
  };
  const onMove = (event: PointerEvent) => {
    track(event);
    if (held) {
      const dx = event.clientX - lastX;
      lastX = event.clientX;
      moved += Math.abs(dx);
      held.spin = clamp(held.spin + dx * 0.009, -2.6, 2.6);
      return;
    }
    if (event.pointerType === 'mouse') setHover(event.target === canvas ? pick() : null);
  };
  const setHover = (toy: Toy | null) => {
    if (toy === hovered) return;
    hovered = toy;
    canvas.style.cursor = toy ? 'pointer' : '';
    if (toy) label.textContent = names[toy.role.slug] ?? '';
    label.dataset.on = toy ? 'sim' : 'nao';
  };
  const onDown = (event: PointerEvent) => {
    track(event);
    held = pick();
    moved = 0;
    lastX = event.clientX;
    if (held) setHover(held);
  };
  const onUp = () => {
    if (!held) return;
    const toy = held;
    held = null;
    if (moved < 8) onPick(toy.role.slug);
  };
  const onCancel = () => {
    held = null;
    setHover(null);
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  canvas.addEventListener('pointerleave', onCancel);

  // --- quadro a quadro ---
  let slow = 0;
  let counted = 0;
  const place = new THREE.Vector3();

  /** Aparelho apertado: baixa a resolução antes de perder fluidez. */
  const adapt = (raw: number) => {
    if (now > 2 && raw < 0.25) {
      counted += 1;
      slow += raw;
      if (counted === 45) {
        if (slow / counted > 1 / 42 && pixels > 1) {
          pixels = Math.max(1, pixels - 0.5);
          layout();
        } else if (slow / counted > 1 / 30 && renderer.shadowMap.enabled) {
          key.castShadow = false;
          renderer.shadowMap.enabled = false;
        }
        counted = slow = 0;
      }
    }
  };

  const update = (dt: number) => {
    now += dt;
    const scroll = clamp(-canvas.getBoundingClientRect().top / height, 0, 1);
    const idle = now - lastMove > 4;
    smooth.x = damp(smooth.x, idle ? 0 : pointer.x, 2.6, dt);
    smooth.y = damp(smooth.y, idle ? 0 : pointer.y, 2.6, dt);

    camera.position.x = smooth.x * 0.3;
    camera.position.y = 1.9 + smooth.y * 0.16;
    camera.lookAt(0, 0.55 - scroll * 0.4, 0);
    set.rotation.y = -0.14 + scroll * 0.22;

    // Onde o David está na tela, para a cabeça apontar para o cursor de verdade.
    const center = tall ? 0 : (world.position.x / scale / width) * 2;
    const nearHim = !idle && Math.abs(pointer.x - center) * width * scale < 1.6 && Math.abs(pointer.y - 0.15) < 0.4;
    person.update(dt, (pointer.x - center) * 1.3, pointer.y * 1.1 - 0.12, idle, nearHim && !hovered);

    halo.position.x = smooth.x * 0.12;
    const orbit = tall ? ORBIT.tall : ORBIT.wide;
    // O arco inteiro vai e volta bem devagar, como um móbile.
    const sway = Math.sin(now * 0.22) * 0.045;
    for (const toy of toys) {
      const { anchor, puppet, phase, angle } = toy;
      if (!anchor.visible) continue;
      if (angle !== null) {
        const wide = 1 + scroll * 0.16;
        anchor.position.set(Math.cos(angle + sway) * orbit.rx * wide, orbit.y + Math.sin(angle + sway) * orbit.ry * wide, -0.5);
        // Fica quase parado no ar e se desloca um pouco com o cursor.
        puppet.root.position.set(-smooth.x * 0.07, Math.sin(now * 0.55 + phase) * 0.03 - smooth.y * 0.04, 0);
      }
      if (toy !== held) toy.spin = damp(toy.spin, 0, 2.2, dt);
      // Cada um olha um pouco para o meio da cena.
      puppet.root.rotation.y = clamp(anchor.position.x * -0.13, -0.4, 0.4) * (1 - puppet.attention * 0.5) + toy.spin;
      toy.anchor.getWorldPosition(place).project(camera);
      const x = idle ? Math.sin(now * 0.23 + phase) * 0.5 : (pointer.x - place.x) * 1.4;
      const y = idle ? Math.sin(now * 0.31 + phase * 2) * 0.25 : (pointer.y - place.y) * 1.2;
      puppet.update(dt, x, y, toy === hovered);
    }

    if (hovered) {
      hovered.puppet.root.getWorldPosition(place);
      place.y += hovered.role.size * 1.3;
      place.project(camera);
      label.style.transform = `translate(${((place.x + 1) / 2) * width}px, ${((1 - place.y) / 2) * height}px) translate(-50%, -100%)`;
    }
  };

  const draw = () => {
    const raw = clock.getDelta();
    adapt(raw);
    update(Math.min(raw, 1 / 30));
    renderer.render(scene, camera);
  };

  if (import.meta.env.DEV) {
    // Para os testes: adianta a cena sem esperar o relógio e desenha na hora.
    const advance = (seconds: number) => {
      for (let i = 0; i < seconds * 60; i += 1) update(1 / 60);
    };
    Object.assign(window, { __stage: { advance, render: () => renderer.render(scene, camera), info: renderer.info, scene, toys } });
  }

  // Só desenha com a cena na tela e a aba aberta.
  let visible = true;
  const run = () => {
    const on = visible && !document.hidden && !disposed;
    if (on && !frame) {
      clock.getDelta();
      const tick = () => {
        frame = requestAnimationFrame(tick);
        draw();
      };
      frame = requestAnimationFrame(tick);
    } else if (!on && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  seen.observe(canvas);
  document.addEventListener('visibilitychange', run);
  const resize = new ResizeObserver(layout);
  resize.observe(canvas);

  await renderer.compileAsync(scene, camera);
  // Começa na pose da foto que segurava o lugar; o aceno vem logo depois. O primeiro
  // desenho é o mais pesado, então sai antes da troca.
  for (let i = 0; i < 24; i += 1) update(1 / 60);
  renderer.render(scene, camera);
  onReady();
  run();

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    seen.disconnect();
    resize.disconnect();
    document.removeEventListener('visibilitychange', run);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointercancel', onCancel);
    canvas.removeEventListener('pointerleave', onCancel);
    release();
  };
};
