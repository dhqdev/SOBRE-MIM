import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CAST, type Role } from './cast';
import { softShadow, studioEnvironment } from './lights';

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
  /** Posição e escala de base; dentro dele, `body` pula, gira e amassa. */
  anchor: THREE.Group;
  body: THREE.Object3D;
  phase: number;
  born: number;
  grow: Spring;
  hop: Spring;
  spin: number;
  spinSpeed: number;
}

/** Mola amortecida: é ela que dá o balanço de desenho animado. */
class Spring {
  velocity = 0;
  constructor(
    public value: number,
    public target = value,
    private stiffness = 170,
    private damping = 13,
  ) {}
  step(dt: number) {
    this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
}

const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;

export const createStage = async ({ canvas, label, names, onPick, onReady }: StageOptions) => {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const environment = studioEnvironment(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.86;

  const key = new THREE.DirectionalLight('#fff0dc', 1.75);
  key.position.set(-4.5, 7.5, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 24 });
  const rim = new THREE.DirectionalLight('#c4b0ff', 1.6);
  rim.position.set(5, 4, -5);
  scene.add(key, rim, new THREE.HemisphereLight('#ffffff', '#c9b8ff', 0.5));

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80);
  const world = new THREE.Group();
  scene.add(world);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let disposed = false;
  let frame = 0;

  const release = () => {
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as THREE.Material[]) material.dispose();
    });
    environment.dispose();
    renderer.dispose();
  };

  let model: THREE.Group;
  try {
    model = (await loader.loadAsync('/media/3d/cena.glb')).scene;
  } catch (error) {
    release();
    throw error;
  }

  const part = (name: string) => model.getObjectByName(name);
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = object.receiveShadow = true;
  });

  // --- a mesa e o David ---
  const set = new THREE.Group();
  const desk = ['desk', 'laptop', 'mug', 'plant'].map(part);
  const david = ['david_body', 'david_arm_l', 'david_arm_r'].map(part);
  const hands = ['david_hand_l', 'david_hand_r'].map(part);
  const eyes = ['david_eye_l', 'david_eye_r'].map(part);
  const skull = part('david_head')!;
  const head = new THREE.Group();
  head.position.copy(skull.position);
  // o pescoço é o eixo, e não o centro da cabeça
  const NECK = 0.62;
  head.position.y -= NECK;
  for (const piece of [skull, ...eyes]) {
    if (!piece) continue;
    piece.position.sub(head.position);
    head.add(piece);
  }
  const person = new THREE.Group();
  person.add(...[...david, ...hands, head].filter((piece): piece is THREE.Object3D => !!piece));
  set.add(...desk.filter((piece): piece is THREE.Object3D => !!piece), person);
  const shadow = softShadow();
  shadow.scale.set(7.4, 3.4, 1);
  shadow.position.set(0, -1.62, -0.1);
  set.add(shadow);
  world.add(set);
  const handRest = hands.map((hand) => hand!.position.y);
  const eyeScale = eyes.map((eye) => eye!.scale.y);

  // --- os personagens dos projetos ---
  const toys: Toy[] = [];
  CAST.forEach((role, index) => {
    const mesh = part(role.slug);
    if (!mesh) return;
    const anchor = new THREE.Group();
    const body = new THREE.Group();
    mesh.position.set(0, 0, 0);
    body.add(mesh);
    anchor.add(body);
    world.add(anchor);
    toys.push({
      role, anchor, body,
      phase: index * 1.7,
      born: 0.35 + index * 0.075,
      grow: new Spring(0, 0, 150, 11),
      hop: new Spring(0, 0, 210, 9),
      spin: 0,
      spinSpeed: 0,
    });
  });
  const stand = new Spring(0, 0, 120, 12);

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
    tall = width < 860;
    // Quanto da cena precisa caber, em unidades do mundo.
    const needWide = tall ? 5.7 : 10.7;
    const needHigh = tall ? 7.5 : 6.5;
    const usable = tall ? width : Math.min(width * 0.62, 900);
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(needHigh / 2 / half, (needWide * (height / usable)) / 2 / half);
    camera.position.set(0, 1.9, distance);
    // No computador a cena mora à direita do texto.
    const perPixel = (2 * half * distance) / height;
    world.position.x = tall ? 0 : (Math.min(width / 2, 640) - usable * 0.4) * perPixel;
    world.position.y = tall ? -0.75 : -0.72;
    scale = perPixel;
    camera.updateProjectionMatrix();
    for (const { role, anchor } of toys) {
      const spot = tall ? role.tall : role.wide;
      anchor.visible = !!spot;
      if (spot) anchor.position.set(...spot);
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
      if (!toy.anchor.visible || toy.grow.value < 0.5) continue;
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
      held.spinSpeed = dx * 0.55;
      held.spin += dx * 0.012;
      return;
    }
    if (event.pointerType === 'mouse') setHover(event.target === canvas ? pick() : null);
  };
  const setHover = (toy: Toy | null) => {
    if (toy === hovered) return;
    hovered = toy;
    canvas.style.cursor = toy ? 'pointer' : '';
    if (toy) {
      toy.hop.velocity += 5;
      label.textContent = names[toy.role.slug] ?? '';
    }
    label.dataset.on = toy ? 'sim' : 'nao';
  };
  const onDown = (event: PointerEvent) => {
    track(event);
    held = pick();
    moved = 0;
    lastX = event.clientX;
    if (held) {
      held.hop.velocity -= 4;
      setHover(held);
    }
  };
  const onUp = () => {
    if (!held) return;
    const toy = held;
    held = null;
    if (moved < 8) {
      toy.hop.velocity += 11;
      toy.spinSpeed = 13;
      onPick(toy.role.slug);
    }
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
  let blinkAt = 2.2;
  let slow = 0;
  let counted = 0;
  const place = new THREE.Vector3();

  /** Aparelho apertado: baixa a resolução antes de perder fluidez. */
  const adapt = (raw: number) => {
    if (now > 1.5 && raw < 0.25) {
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
    // Sem o mouse por perto (e no celular), ele olha em volta sozinho.
    const lookX = idle ? Math.sin(now * 0.55) * 0.55 : pointer.x;
    const lookY = idle ? Math.sin(now * 0.8) * 0.2 : pointer.y;
    smooth.x = damp(smooth.x, lookX, 4, dt);
    smooth.y = damp(smooth.y, lookY, 4, dt);

    camera.position.x = smooth.x * 0.55;
    camera.position.y = 1.9 + smooth.y * 0.28;
    camera.lookAt(0, 0.55 - scroll * 0.6, 0);

    stand.target = 1;
    const rise = stand.step(dt);
    set.scale.setScalar(Math.max(0.001, rise));
    set.rotation.y = -0.16 + scroll * 0.5;

    // David: cabeça segue o ponteiro, respira, digita e pisca
    const center = tall ? 0 : (world.position.x / scale / width) * 2;
    const yaw = clamp((smooth.x - center) * 0.75, -0.6, 0.6);
    head.rotation.y = damp(head.rotation.y, yaw + 0.16, 7, dt);
    head.rotation.x = damp(head.rotation.x, clamp(-smooth.y * 0.3 + 0.02, -0.26, 0.3), 7, dt);
    head.rotation.z = Math.sin(now * 0.9) * 0.025 - yaw * 0.08;
    person.position.y = Math.sin(now * 1.7) * 0.018;
    const typing = idle ? 1 : 0.35;
    hands.forEach((hand, index) => {
      hand!.position.y = handRest[index] + Math.max(0, Math.sin(now * 13 + index * 2.1) * Math.sin(now * 2.3 + index)) * 0.07 * typing;
    });
    const closing = now - blinkAt;
    if (closing > 0.18) blinkAt = now + 1.8 + Math.random() * 3;
    const lid = closing > 0 && closing < 0.18 ? Math.abs(closing / 0.09 - 1) : 1;
    eyes.forEach((eye, index) => (eye!.scale.y = eyeScale[index] * Math.max(0.08, lid)));

    for (const toy of toys) {
      const { role, anchor, body, phase, grow, hop } = toy;
      if (!anchor.visible) continue;
      grow.target = now > toy.born ? (toy === hovered ? 1.14 : 1) : 0;
      const size = Math.max(0.001, grow.step(dt)) * role.size;
      const jump = hop.step(dt);
      const float = Math.sin(now * 1.15 + phase);
      const depth = 1 + anchor.position.z * 0.16;
      body.position.x = -smooth.x * 0.16 * depth + Math.sign(anchor.position.x) * scroll * 1.6;
      body.position.y = float * 0.09 + Math.max(-0.12, jump * 0.5) + smooth.y * -0.08 * depth + scroll * (0.6 + (phase % 1.3)) * 1.6;
      // Amassa ao cair e estica ao subir, sem mudar de volume.
      const stretch = clamp(1 + hop.velocity * 0.022, 0.8, 1.25);
      body.scale.set(size / Math.sqrt(stretch), size * stretch, size / Math.sqrt(stretch));

      if (toy !== held) {
        toy.spinSpeed = damp(toy.spinSpeed, 0, 2.4, dt);
        toy.spin += toy.spinSpeed * dt;
        // Volta a olhar para a frente pela volta mais curta.
        const front = Math.round(toy.spin / (Math.PI * 2)) * Math.PI * 2;
        if (Math.abs(toy.spinSpeed) < 3) toy.spin = damp(toy.spin, front, 3, dt);
      }
      body.rotation.set(
        float * 0.05 + smooth.y * -0.12,
        role.turn + toy.spin + smooth.x * 0.3 + Math.sin(now * 0.7 + phase) * 0.12,
        Math.cos(now * 0.9 + phase) * 0.06,
      );
    }

    if (hovered) {
      hovered.anchor.getWorldPosition(place);
      place.y += hovered.role.size * 1.35 + hovered.body.position.y;
      place.x += hovered.body.position.x;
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
    // Para os testes: adianta a cena sem esperar o relógio.
    Object.assign(window, {
      __stage: { advance: (seconds: number) => { for (let i = 0; i < seconds * 60; i += 1) update(1 / 60); }, info: renderer.info },
    });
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
