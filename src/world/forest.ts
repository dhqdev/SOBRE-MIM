import * as THREE from 'three';
import { PEEK, shared3d } from './surface';
import { makeCanvas } from './textures';

/**
 * Árvores e arbustos. A copa é feita de "cartões" com folhas recortadas em
 * volta de um miolo escuro; o vento balança tudo na placa de vídeo. Cada
 * espécie é uma malha instanciada com duas versões: a de perto e a de longe.
 */

export type Species =
  | 'pinheiro'
  | 'arvore'
  | 'frondosa'
  | 'laranjeira'
  | 'macieira'
  | 'ipe'
  | 'salgueiro'
  | 'arbusto'
  | 'florido';

/* ------------------------------------------------------ desenho das folhas */

const LEAF = 256;
/** Quadrantes da textura: folha larga, agulha de pinheiro, ramo caído, flor. */
const SHEET = { broad: [0, 0], needle: [1, 0], strand: [0, 1], bloom: [1, 1] } as const;
type Sheet = keyof typeof SHEET;

/**
 * Vermelho = claro/escuro, verde = recorte. Sem usar a transparência do
 * canvas as bordas não ganham aquele contorno escuro.
 */
const leafTexture = () => {
  const { canvas, ctx } = makeCanvas(LEAF * 2, LEAF * 2);
  ctx.fillStyle = 'rgb(150,0,0)';
  ctx.fillRect(0, 0, LEAF * 2, LEAF * 2);
  let seed = 4242;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const inSheet = (sheet: Sheet, draw: () => void) => {
    const [sx, sy] = SHEET[sheet];
    ctx.save();
    ctx.translate(sx * LEAF, sy * LEAF);
    ctx.beginPath();
    ctx.rect(1, 1, LEAF - 2, LEAF - 2);
    ctx.clip();
    draw();
    ctx.restore();
  };
  const leaf = (x: number, y: number, angle: number, long: number, wide: number, tone: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const v = Math.round(tone);
    ctx.fillStyle = `rgb(${v},255,0)`;
    ctx.beginPath();
    ctx.moveTo(-long / 2, 0);
    ctx.quadraticCurveTo(0, -wide, long / 2, 0);
    ctx.quadraticCurveTo(0, wide, -long / 2, 0);
    ctx.fill();
    // meia folha mais clara: dá a nervura
    ctx.fillStyle = `rgb(${Math.min(255, v + 22)},255,0)`;
    ctx.beginPath();
    ctx.moveTo(-long / 2, 0);
    ctx.quadraticCurveTo(0, -wide, long / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  const c = LEAF / 2;
  inSheet('broad', () => {
    for (let i = 0; i < 150; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * LEAF * 0.4;
      const k = i / 150;
      leaf(c + Math.cos(a) * r, c + Math.sin(a) * r, a + (rand() - 0.5) * 1.6, 30 + rand() * 16, 9 + rand() * 4, 105 + k * 100 + rand() * 25);
    }
  });
  inSheet('needle', () => {
    // um galho com agulhas dos dois lados e raminhos
    const branch = (x0: number, y0: number, angle: number, length: number, width: number) => {
      for (let i = 0; i < length; i += 3) {
        const k = i / length;
        const x = x0 + Math.cos(angle) * i;
        const y = y0 + Math.sin(angle) * i;
        for (const side of [-1, 1]) {
          const tone = 110 + rand() * 90;
          leaf(x, y, angle + side * (0.75 + rand() * 0.3), width * (1.25 - k * 0.7) * (0.8 + rand() * 0.4), 2.6, tone);
        }
      }
    };
    branch(8, c, 0, LEAF * 0.9, 34);
    for (let i = 0; i < 6; i++)
      for (const side of [-1, 1])
        branch(26 + i * 32, c, side * (0.85 - i * 0.05), LEAF * (0.42 - i * 0.05), 24);
  });
  inSheet('strand', () => {
    for (let s = 0; s < 11; s++) {
      const x = 16 + (s / 10) * (LEAF - 32) + (rand() - 0.5) * 10;
      const end = LEAF * (0.62 + rand() * 0.36);
      for (let y = 0; y < end; y += 5) {
        const tone = 115 + rand() * 95;
        const side = rand() > 0.5 ? 1 : -1;
        leaf(x + Math.sin(y * 0.03 + s) * 4, y + 4, Math.PI / 2 + side * (0.35 + rand() * 0.4), 22, 4.5, tone);
      }
    }
  });
  inSheet('bloom', () => {
    for (let i = 0; i < 95; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * LEAF * 0.4;
      const x = c + Math.cos(a) * r;
      const y = c + Math.sin(a) * r;
      const tone = 130 + (i / 95) * 75 + rand() * 30;
      const turn = rand() * 6;
      for (let p = 0; p < 5; p++) {
        const b = turn + (p / 5) * Math.PI * 2;
        leaf(x + Math.cos(b) * 7, y + Math.sin(b) * 7, b, 17, 7, tone);
      }
    }
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  return texture;
};

/* ---------------------------------------------------------- modelagem */

/** Junta tronco, miolo e cartões de folha numa geometria só. */
class Plant {
  private position: number[] = [];
  private normal: number[] = [];
  private uv: number[] = [];
  private color: number[] = [];
  /** x = é folha? (usa o recorte), y = quanto balança. */
  private info: number[] = [];

  private push(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, c: THREE.Color, leaf: number, sway: number) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.color.push(c.r, c.g, c.b);
    this.info.push(leaf, sway);
  }

  /** Peça maciça (tronco, miolo, fruta). `tone` muda a cor por ponto. */
  solid(
    geometry: THREE.BufferGeometry,
    matrix: THREE.Matrix4,
    color: string,
    sway: (y: number) => number = () => 0,
    tone: (p: THREE.Vector3) => number = () => 1,
  ) {
    const g = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(matrix);
    const base = new THREE.Color(color);
    const c = new THREE.Color();
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let i = 0; i < g.attributes.position.count; i++) {
      p.fromBufferAttribute(g.attributes.position, i);
      n.fromBufferAttribute(g.attributes.normal, i);
      this.push(p, n, p.x + p.z, p.y, c.copy(base).multiplyScalar(tone(p)), 0, sway(p.y));
    }
    g.dispose();
    return this;
  }

  /** Cartão de folhas: `out` é pra onde ele olha e `up` o lado de cima. */
  card(
    center: THREE.Vector3,
    out: THREE.Vector3,
    up: THREE.Vector3,
    w: number,
    h: number,
    sheet: Sheet,
    color: THREE.Color,
    normal: THREE.Vector3,
    sway: number,
    /** Balanço da ponta de cima e de baixo (o ramo do salgueiro só mexe embaixo). */
    ends: [number, number] = [1, 1],
  ) {
    const right = new THREE.Vector3().crossVectors(up, out).normalize();
    const top = new THREE.Vector3().crossVectors(out, right).normalize();
    const [sx, sy] = SHEET[sheet];
    const at = (x: number, y: number) =>
      center
        .clone()
        .addScaledVector(right, x * w * 0.5)
        .addScaledVector(top, y * h * 0.5);
    const corner = (x: number, y: number) =>
      this.push(
        at(x, y),
        normal,
        (sx + 0.5 + x * 0.49) / 2,
        1 - (sy + 0.5 - y * 0.49) / 2,
        color,
        1,
        sway * (y > 0 ? ends[0] : ends[1]),
      );
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ])
      corner(x, y);
    return this;
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    geometry.setAttribute('info', new THREE.Float32BufferAttribute(this.info, 2));
    return geometry;
  }
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const place = (x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(
    V(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)),
    V(sx, sy, sz),
  );
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const trunkGeometry = (bottom: number, top: number, sides: number) => {
  const g = new THREE.CylinderGeometry(top, bottom, 1, sides, 1, true);
  g.translate(0, 0.5, 0);
  return g;
};

/** Copa: bolas de folhagem (miolo escuro e cartões virados pra fora). */
const crown = (
  plant: Plant,
  blobs: [number, number, number, number][],
  colors: string[],
  options: { cards: number; size: number; sheet?: Sheet; core?: string; seed?: number; coreDetail?: number },
) => {
  const rand = dice(options.seed ?? 77);
  const center = V(0, 0, 0);
  blobs.forEach(([x, y, z, r]) => center.add(V(x * r, y * r, z * r)));
  center.divideScalar(blobs.reduce((sum, b) => sum + b[3], 0));
  const low = Math.min(...blobs.map((b) => b[1] - b[3]));
  const high = Math.max(...blobs.map((b) => b[1] + b[3]));
  const core = new THREE.IcosahedronGeometry(1, options.coreDetail ?? 0);
  const tones = colors.map((c) => new THREE.Color(c));
  blobs.forEach(([x, y, z, r], b) => {
    if (options.core) plant.solid(core, place(x, y, z, r * 0.78, r * 0.7, r * 0.78), options.core, (h) => h * 0.02);
    const n = Math.max(3, Math.round(options.cards * r * r));
    for (let i = 0; i < n; i++) {
      // espiral de Fibonacci: cobre a bola por igual
      const k = (i + 0.5) / n;
      const lift = 1 - 1.72 * k;
      const ring = Math.sqrt(Math.max(0, 1 - lift * lift));
      const a = i * 2.39996 + b * 1.7;
      const out = V(Math.cos(a) * ring, lift, Math.sin(a) * ring);
      const at = V(x, y, z).addScaledVector(out, r * (0.8 + rand() * 0.16));
      const facing = out
        .clone()
        .add(V(rand() - 0.5, rand() - 0.2, rand() - 0.5).multiplyScalar(0.9))
        .normalize();
      const height = (at.y - low) / (high - low || 1);
      const color = tones[Math.floor(rand() * tones.length)]
        .clone()
        .multiplyScalar(0.55 + 0.6 * height + rand() * 0.16);
      const normal = at.clone().sub(center).normalize().lerp(out, 0.45).add(V(0, 0.25, 0)).normalize();
      const size = options.size * (0.8 + rand() * 0.45) * (0.65 + r * 0.32);
      const up = Math.abs(facing.y) > 0.9 ? V(1, 0, 0) : V(rand() - 0.5, 1, rand() - 0.5);
      plant.card(at, facing, up, size, size, options.sheet ?? 'broad', color, normal, 0.35 + at.y * 0.09);
    }
  });
  core.dispose();
};

const BARK = '#6f5640';

const pineTree = (near: boolean) => {
  const plant = new Plant();
  const rand = dice(91);
  plant.solid(trunkGeometry(0.24, 0.07, near ? 7 : 4), place(0, -0.2, 0, 1, 5.6, 1), '#5e4836', (y) => y * 0.015);
  const cone = new THREE.ConeGeometry(1, 1, near ? 8 : 6, 1, true);
  plant.solid(cone, place(0, 3.45, 0, 1.02, 4.9, 1.02), '#446b44', (y) => y * 0.02);
  const tiers = near ? 8 : 4;
  const tones = ['#4d7d48', '#437243', '#5c8a50'].map((c) => new THREE.Color(c));
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1);
    const y = 1.3 + k * 4.1;
    const reach = (1 - k) * 1.75 + 0.34;
    const count = near ? Math.round(8 - k * 3) : 5;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + t * 0.8 + rand() * 0.3;
      const dir = V(Math.cos(a), 0, Math.sin(a));
      const slope = 0.36 + rand() * 0.18;
      // o galho sai do tronco e cai um pouco: o cartão deita sobre ele
      const along = dir.clone().setY(-slope).normalize();
      const out = V(0, 1, 0).addScaledVector(dir, slope).normalize();
      const middle = V(0, y, 0).addScaledVector(along, reach * 0.55);
      const side = new THREE.Vector3().crossVectors(out, along);
      const color = tones[Math.floor(rand() * 3)].clone().multiplyScalar(0.72 + k * 0.5 + rand() * 0.15);
      plant.card(middle, out, side, reach * 1.2, reach * (near ? 1.0 : 1.5), 'needle', color, dir.clone().setY(0.75).normalize(), 0.25 + k * 0.5);
      // segunda folha em pé: cheio também quando visto de lado
      if (near || i % 2 === 0)
        plant.card(middle, side, out, reach * 1.2, reach * 0.8, 'needle', color.clone().multiplyScalar(0.85), dir.clone().setY(0.4).normalize(), 0.25 + k * 0.5);
    }
  }
  cone.dispose();
  return plant.build();
};

const roundTree = (near: boolean, colors: string[], blobs: [number, number, number, number][], fruit?: string) => {
  const plant = new Plant();
  const top = Math.min(...blobs.map((b) => b[1])) + 0.3;
  plant.solid(trunkGeometry(0.3, 0.17, near ? 8 : 4), place(0, -0.2, 0, 1, top + 0.2, 1), BARK);
  if (near) {
    const branch = trunkGeometry(0.13, 0.06, 5);
    for (const [x, y, z] of blobs.slice(1, 4)) {
      const from = V(0, top * 0.62, 0);
      const to = V(x, y - 0.2, z);
      const direction = to.clone().sub(from);
      const m = new THREE.Matrix4().compose(
        from,
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), direction.clone().normalize()),
        V(1, direction.length(), 1),
      );
      plant.solid(branch, m, BARK);
    }
    branch.dispose();
  }
  crown(plant, blobs, colors, {
    cards: near ? 13 : 4.2,
    size: near ? 1.35 : 2.3,
    core: '#3f5a2b',
    seed: Math.round(blobs[1][0] * 1000) + 300,
  });
  if (fruit) {
    const ball = new THREE.IcosahedronGeometry(near ? 0.15 : 0.22, near ? 1 : 0);
    const count = near ? 16 : 7;
    for (let i = 0; i < count; i++) {
      const [x, y, z, r] = blobs[i % blobs.length];
      const a = i * 2.4;
      const h = -0.55 + ((i * 5) % 7) * 0.13;
      const ring = Math.sqrt(1 - h * h);
      plant.solid(ball, place(x + Math.cos(a) * ring * r * 1.02, y + h * r, z + Math.sin(a) * ring * r * 1.02, 1), fruit, (q) => q * 0.03);
    }
    ball.dispose();
  }
  return plant.build();
};

const ipeTree = (near: boolean) => {
  const plant = new Plant();
  const blobs: [number, number, number, number][] = [
    [0, 5.3, 0, 1.55],
    [1.35, 4.7, 0.4, 1.15],
    [-1.25, 4.8, 0.5, 1.2],
    [0.2, 4.7, -1.35, 1.1],
    [0.3, 4.55, 1.4, 1.0],
    [-0.7, 5.9, -0.5, 0.95],
  ];
  plant.solid(trunkGeometry(0.34, 0.2, near ? 8 : 4), place(0, -0.2, 0, 1, 3.9, 1), '#5b4a3e');
  const branch = trunkGeometry(0.17, 0.06, near ? 5 : 3);
  for (const [x, y, z] of blobs) {
    const from = V(0, 2.9, 0);
    const direction = V(x, y - 0.1, z).sub(from);
    plant.solid(
      branch,
      new THREE.Matrix4().compose(
        from,
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), direction.clone().normalize()),
        V(1, direction.length(), 1),
      ),
      '#5b4a3e',
    );
  }
  branch.dispose();
  crown(plant, blobs, ['#b06ad8', '#9a4fc9', '#c98be6', '#8a43b8'], {
    cards: near ? 12 : 4,
    size: near ? 1.35 : 2.3,
    sheet: 'bloom',
    core: '#6b3a8c',
    seed: 900,
  });
  return plant.build();
};

const willowTree = (near: boolean) => {
  const plant = new Plant();
  const rand = dice(515);
  plant.solid(trunkGeometry(0.42, 0.24, near ? 8 : 4), place(0, -0.2, 0, 1, 3.9, 1, 0, 0.05), '#6b5a47');
  const blobs: [number, number, number, number][] = [
    [0, 4.5, 0, 1.6],
    [1.1, 4.1, 0.3, 1.1],
    [-1.0, 4.2, -0.4, 1.15],
    [0.1, 4.1, 1.1, 1.05],
    [0, 4.1, -1.15, 1.05],
  ];
  crown(plant, blobs, ['#86a64a', '#789a42', '#95b257'], {
    cards: near ? 8 : 3,
    size: near ? 1.4 : 2.4,
    core: '#55702f',
    seed: 611,
  });
  const strands = near ? 34 : 12;
  for (let i = 0; i < strands; i++) {
    const a = (i / strands) * Math.PI * 2 * 1.0 + rand() * 0.2;
    const r = 1.35 + ((i * 7) % 5) * 0.2;
    const h = 2.3 + rand() * 1.1;
    const dir = V(Math.cos(a), 0, Math.sin(a));
    const out = dir.clone().applyAxisAngle(V(0, 1, 0), (rand() - 0.5) * 0.9);
    const color = new THREE.Color(i % 3 ? '#86a64a' : '#9bb85c').multiplyScalar(0.75 + rand() * 0.35);
    plant.card(
      V(dir.x * r, 4.15 - h / 2, dir.z * r),
      out,
      V(0, 1, 0),
      near ? 1.15 : 1.9,
      h,
      'strand',
      color,
      dir.clone().setY(0.35).normalize(),
      1.5,
      [0.25, 1],
    );
  }
  return plant.build();
};

const bushPlant = (near: boolean, flowers: boolean) => {
  const plant = new Plant();
  const blobs: [number, number, number, number][] = [
    [0, 0.42, 0, 0.72],
    [0.55, 0.34, 0.15, 0.52],
    [-0.5, 0.34, -0.1, 0.55],
    [0.05, 0.3, 0.5, 0.45],
  ];
  crown(plant, blobs, ['#64853a', '#577a35', '#738f42'], {
    cards: near ? 22 : 9,
    size: near ? 0.92 : 1.3,
    core: '#3b5428',
    seed: 41,
  });
  if (flowers)
    crown(
      plant,
      [
        [0, 0.52, 0, 0.74],
        [0.5, 0.42, 0.18, 0.52],
      ],
      ['#e07aa8', '#e8b54e', '#d9669a'],
      { cards: near ? 12 : 6, size: near ? 0.5 : 0.7, sheet: 'bloom', seed: 58 },
    );
  return plant.build();
};

const ROUND: [number, number, number, number][] = [
  [0, 3.1, 0, 1.55],
  [1.0, 2.7, 0.45, 1.1],
  [-0.95, 2.8, -0.3, 1.15],
  [0.15, 2.65, -1.0, 1.0],
  [-0.2, 2.6, 1.0, 0.95],
  [0.1, 4.05, -0.2, 1.0],
];
const WIDE: [number, number, number, number][] = [
  [0, 3.5, 0, 1.45],
  [1.35, 3.2, 0.2, 1.15],
  [-1.25, 3.35, 0.4, 1.2],
  [0.3, 3.2, -1.25, 1.1],
  [-0.4, 3.15, 1.2, 1.05],
  [0.75, 4.25, 0.5, 0.95],
  [-0.6, 4.3, -0.5, 1.0],
];
const MANGO = ['#5b8035', '#4f7530', '#6b8f3e'];
const LIGHT = ['#7a9a45', '#6c8e3d', '#8aa650'];

const MODELS: Record<Species, (near: boolean) => THREE.BufferGeometry> = {
  pinheiro: pineTree,
  arvore: (near) => roundTree(near, MANGO, ROUND),
  frondosa: (near) => roundTree(near, LIGHT, WIDE),
  laranjeira: (near) => roundTree(near, MANGO, ROUND, '#f08a24'),
  macieira: (near) => roundTree(near, LIGHT, ROUND, '#c8322b'),
  ipe: ipeTree,
  salgueiro: willowTree,
  arbusto: (near) => bushPlant(near, false),
  florido: (near) => bushPlant(near, true),
};

/* ---------------------------------------------------------- material */

const SWAY = /* glsl */ `
  #ifdef USE_INSTANCING
  {
    vec3 root = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
    float gust = 0.5 + 0.5 * sin(uTime * 0.6 + root.x * 0.05 + root.z * 0.07);
    float wave = sin(uTime * 1.7 + root.x + root.z + position.x * 0.9 + position.y * 0.6);
    float flutter = sin(uTime * 4.6 + position.z * 3.1 + position.x * 2.3 + root.x);
    transformed.x += info.y * (0.05 * wave * (0.4 + gust) + 0.022 * flutter);
    transformed.z += info.y * (0.035 * wave * (0.4 + gust) + 0.018 * flutter);
  }
  #endif
`;
const VERTEX_HEAD = `#include <common>
  attribute vec2 info;
  uniform float uTime;
  varying vec2 vLeaf;
  varying float vIsLeaf;`;
const BEGIN = `#include <begin_vertex>
  vLeaf = uv;
  vIsLeaf = info.x;
  ${SWAY}`;

const foliageMaterials = () => {
  const map = { value: leafTexture() };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uLeaves: map,
      uTime: shared3d.uTime,
      uFocus: shared3d.uFocus,
      uSunDir: shared3d.uSunDir,
      uSunColor: shared3d.uSunColor,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', VERTEX_HEAD)
      .replace('#include <begin_vertex>', BEGIN);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uLeaves;
        uniform vec3 uFocus;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec2 vLeaf;
        varying float vIsLeaf;`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        ${PEEK}
        diffuseColor.rgb *= vColor;
        if (vIsLeaf > 0.5) {
          vec2 leaf = texture2D(uLeaves, vLeaf).rg;
          if (leaf.g < 0.42) discard;
          diffuseColor.rgb *= 0.42 + leaf.r * 1.05;
        } else {
          // casca do tronco
          diffuseColor.rgb *= 0.8 + 0.25 * sin(vLeaf.x * 38.0 + sin(vLeaf.y * 5.0) * 1.5);
        }
        `,
      )
      // a folha pega luz dos dois lados: a normal é a da copa, não a do cartão
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        // contra o sol a folha fica acesa por dentro
        float back = pow(max(dot(normalize(vViewPosition), -(viewMatrix * vec4(uSunDir, 0.0)).xyz), 0.0), 3.0);
        outgoingLight += diffuseColor.rgb * uSunColor * back * 0.55 * vIsLeaf;
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'sitio-folha';

  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uLeaves: map, uTime: shared3d.uTime });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', VERTEX_HEAD)
      .replace('#include <begin_vertex>', BEGIN);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uLeaves;\nvarying vec2 vLeaf;\nvarying float vIsLeaf;',
      )
      .replace(
        '#include <alphatest_fragment>',
        'if (vIsLeaf > 0.5 && texture2D(uLeaves, vLeaf).g < 0.4) discard;',
      );
  };
  depth.customProgramCacheKey = () => 'sitio-folha-sombra';
  return { material, depth, map };
};

/* ------------------------------------------------------------ a mata */

interface Planted {
  matrix: Float32Array;
  x: number;
  y: number;
  z: number;
  radius: number;
  tint: [number, number, number];
}

interface Grove {
  plants: Planted[];
  near: THREE.InstancedMesh;
  far: THREE.InstancedMesh;
}

const RADIUS: Record<Species, number> = {
  pinheiro: 3.6,
  arvore: 3.4,
  frondosa: 3.8,
  laranjeira: 3.4,
  macieira: 3.4,
  ipe: 4.4,
  salgueiro: 3.8,
  arbusto: 1.4,
  florido: 1.4,
};

export class Forest {
  private planted = new Map<Species, Planted[]>();
  private groves: Grove[] = [];
  private textures: THREE.Texture[] = [];
  private frustum = new THREE.Frustum();
  private projection = new THREE.Matrix4();
  private sphere = new THREE.Sphere();
  private last = new THREE.Matrix4();
  private seed = 1;

  constructor(
    private scene: THREE.Scene,
    private shadows: boolean,
  ) {}

  add(species: Species, x: number, y: number, z: number, scale: number) {
    this.seed = (this.seed * 16807) % 2147483647;
    const k = this.seed / 2147483647;
    const stretch = 0.92 + k * 0.18;
    const matrix = new THREE.Matrix4().compose(
      V(x, y, z),
      new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), k * 40),
      V(scale, scale * stretch, scale),
    );
    const list = this.planted.get(species) ?? [];
    this.planted.set(species, list);
    const light = 0.86 + ((k * 7) % 1) * 0.28;
    const warm = ((k * 13) % 1) * 0.16 - 0.06;
    list.push({
      matrix: new Float32Array(matrix.elements),
      x,
      y: y + RADIUS[species] * scale * 0.8,
      z,
      radius: RADIUS[species] * scale,
      tint: [light * (1 + warm), light, light * (1 - warm)],
    });
  }

  /** Monta as malhas depois que tudo foi plantado. */
  async build(breathe: () => Promise<void>) {
    const { material, depth, map } = foliageMaterials();
    this.textures.push(map.value);
    await breathe();
    for (const [species, plants] of this.planted) {
      const make = (near: boolean) => {
        const m = new THREE.InstancedMesh(MODELS[species](near), material, plants.length);
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(plants.length * 3), 3);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.instanceColor.setUsage(THREE.DynamicDrawUsage);
        m.frustumCulled = false;
        m.matrixAutoUpdate = false;
        // a própria copa se sombreando vira um chuvisco preto; o claro-escuro já está na cor
        m.receiveShadow = false;
        m.castShadow = near && this.shadows;
        m.customDepthMaterial = depth;
        m.count = 0;
        this.scene.add(m);
        return m;
      };
      this.groves.push({ plants, near: make(true), far: make(false) });
      await breathe();
    }
  }

  /** Escolhe, a cada movimento da câmera, quem aparece e em qual versão. */
  update(camera: THREE.PerspectiveCamera, reach: number) {
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    // câmera parada: nada muda
    let moved = 0;
    for (let i = 0; i < 16; i++)
      moved = Math.max(moved, Math.abs(this.projection.elements[i] - this.last.elements[i]));
    if (moved < 0.002) return;
    this.last.copy(this.projection);
    this.frustum.setFromProjectionMatrix(this.projection);
    const eye = camera.position;
    for (const { plants, near, far } of this.groves) {
      let n = 0;
      let f = 0;
      for (const plant of plants) {
        const dx = plant.x - eye.x;
        const dy = plant.y - eye.y;
        const dz = plant.z - eye.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        // folga na borda: a sombra de quem está fora da tela ainda aparece
        this.sphere.center.set(plant.x, plant.y, plant.z);
        this.sphere.radius = plant.radius + (d < reach && this.shadows ? 9 : 0.5);
        if (!this.frustum.intersectsSphere(this.sphere)) continue;
        // arbusto muito longe não faz falta
        if (d > plant.radius * 130) continue;
        const close = d < reach;
        const target = close ? near : far;
        const slot = close ? n++ : f++;
        (target.instanceMatrix.array as Float32Array).set(plant.matrix, slot * 16);
        (target.instanceColor!.array as Float32Array).set(plant.tint, slot * 3);
      }
      for (const [grove, count] of [
        [near, n],
        [far, f],
      ] as const) {
        grove.count = count;
        grove.visible = count > 0;
        if (!count) continue;
        for (const attribute of [grove.instanceMatrix, grove.instanceColor!]) {
          attribute.clearUpdateRanges();
          attribute.addUpdateRange(0, count * attribute.itemSize);
          attribute.needsUpdate = true;
        }
      }
    }
  }

  dispose() {
    this.textures.forEach((texture) => texture.dispose());
  }
}
