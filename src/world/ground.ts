import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BRIDGES,
  CHANNEL,
  POOLS,
  POND,
  S,
  STREAM_HALF,
  STREAM_PATH,
  WATER_Y,
  bridgeDeck,
  groundHeight,
  stillWater,
  terrainHeight,
} from './terrain';
import { box, glow, lambert, live, mesh, seeded, shared, type Kit } from './props';
import { shared3d } from './surface';

/**
 * O que fica no chão do sítio: margens, cachoeira, pontes, cercas, roças e
 * plantas. O relevo mora em `field.ts`, a água em `water.ts`, a grama em
 * `grass.ts` e as árvores em `forest.ts`.
 */

/** Pedras roladas: bolas amassadas pelo ruído, cada uma de um jeito. */
const ROCKS = [3, 11, 23, 42].map((seed) => {
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const lump =
      0.2 * Math.sin(v.x * 2.7 + seed) * Math.cos(v.y * 2.3 - seed * 0.7) +
      0.13 * Math.sin(v.z * 4.6 + seed * 1.3 + v.x * 2) +
      0.05 * Math.sin(v.y * 9 + v.x * 8 + seed);
    // topo achatado e lascas retas, como pedra de rio
    v.multiplyScalar(0.92 + lump);
    v.y = Math.min(v.y, 0.72 + 0.08 * Math.sin(v.x * 3 + seed));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const smooth = mergeVertices(geometry.deleteAttribute('normal').deleteAttribute('uv'), 1e-3);
  smooth.computeVertexNormals();
  return shared(smooth);
});
const pick = <T,>(list: T[], i: number) => list[Math.abs(i) % list.length];

/* -------------------------------------------------------------------- água */

/** Pedras, taboas e vitórias-régias nas margens (a água em si mora em `water.ts`). */
export const banks = (kit: Kit) => {
  driftingBits(kit);
  const rand = seeded(31);
  for (let i = 4; i < STREAM_PATH.length - 4; i += 4) {
    const [x, z] = STREAM_PATH[i];
    const [nx, nz] = STREAM_PATH[i + 1];
    const tx = nx - x;
    const tz = nz - z;
    const length = Math.hypot(tx, tz) || 1;
    const side = rand() > 0.5 ? 1 : -1;
    const offset = STREAM_HALF + 0.2 + rand() * 0.8;
    const rx = x + (-tz / length) * offset * side;
    const rz = z + (tx / length) * offset * side;
    if (nearBridge(rx, rz, 3)) continue;
    const rock = mesh(kit.statics, pick(ROCKS, i >> 2), lambert(rand() > 0.5 ? '#9a978f' : '#85837c'), [
      rx,
      terrainHeight(rx, rz) + 0.1,
      rz,
    ]);
    rock.scale.set(0.5 + rand() * 0.6, 0.35 + rand() * 0.35, 0.5 + rand() * 0.5);
    rock.rotation.y = rand() * 6;
    if (i % 3 === 0)
      reeds(
        kit,
        x + (-tz / length) * (STREAM_HALF - 0.3) * -side,
        z + (tx / length) * (STREAM_HALF - 0.3) * -side,
        rand,
      );
  }
  POOLS.forEach((pool) => {
    for (let i = 0; i < pool.r * 2.2; i++) {
      const a = rand() * Math.PI * 2;
      const r = pool.r + 0.2 + rand() * 0.6;
      const x = pool.x + Math.cos(a) * r;
      const z = pool.z + Math.sin(a) * r;
      const w = stillWater(x, z);
      if (w > -0.4 && w < 1 && !nearBridge(x, z, 3)) reeds(kit, x, z, rand);
    }
  });
  // pedras dentro do riacho: a água espirra em volta (corredeira)
  for (let i = 10; i < STREAM_PATH.length - 20; i += 13) {
    const [x, z] = STREAM_PATH[i];
    const ox = (rand() - 0.5) * STREAM_HALF * 1.2;
    const oz = (rand() - 0.5) * STREAM_HALF * 1.2;
    if (nearBridge(x + ox, z + oz, 4)) continue;
    const rock = mesh(kit.statics, pick(ROCKS, i), lambert('#8f8c84'), [x + ox, WATER_Y + 0.05, z + oz]);
    rock.scale.set(0.45 + rand() * 0.4, 0.3 + rand() * 0.25, 0.45 + rand() * 0.4);
    rock.rotation.y = rand() * 6;
  }
  // vitórias-régias
  const pad = shared(new THREE.CircleGeometry(0.55, 9, 0.4, Math.PI * 2 - 0.4));
  pad.rotateX(-Math.PI / 2);
  const spots: [number, number, number][] = [];
  POOLS.forEach((pool) => {
    for (let i = 0; i < pool.r * 2.6; i++) {
      const a = rand() * Math.PI * 2;
      const r = 2 + rand() * (pool.r - 3);
      const x = pool.x + Math.cos(a) * r;
      const z = pool.z + Math.sin(a) * r;
      if (stillWater(x, z) > -1.6 || nearBridge(x, z, 2.5)) continue;
      // deixa a passagem do canal livre pro barco
      if (Math.hypot(x - CHANNEL[0][0], z - CHANNEL[0][1]) < 6) continue;
      spots.push([x, z, rand()]);
    }
  });
  for (let i = 0; i < 6; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1.5 + rand() * (POND.r - 2.5);
    spots.push([POND.x + Math.cos(a) * r, POND.z + Math.sin(a) * r, rand()]);
  }
  spots.forEach(([x, z, k], i) => {
    const m = mesh(kit.statics, pad, lambert(k > 0.5 ? '#4f9a46' : '#5fae4f'), [x, WATER_Y + 0.03, z]);
    m.rotation.y = k * 6;
    m.scale.setScalar(0.8 + k * 0.6);
    if (i % 3 === 0) {
      box(kit.statics, [0.22, 0.16, 0.22], [x, WATER_Y + 0.12, z], lambert('#ff9ec8'));
      box(kit.statics, [0.1, 0.1, 0.1], [x, WATER_Y + 0.22, z], lambert('#fff1a8'));
    }
  });
};

const nearBridge = (x: number, z: number, margin: number) =>
  BRIDGES.some((b) => Math.hypot(x - b.x, z - b.z) < b.length / 2 + margin);

const reeds = (kit: Kit, x: number, z: number, rand: () => number) => {
  const y = terrainHeight(x, z);
  for (let j = 0; j < 5; j++) {
    const h = 0.9 + rand() * 0.8;
    const stalk = box(
      kit.statics,
      [0.07, h, 0.07],
      [x + (rand() - 0.5) * 0.7, y + h / 2, z + (rand() - 0.5) * 0.7],
      lambert('#5d8f3a'),
    );
    stalk.rotation.z = (rand() - 0.5) * 0.3;
    if (j % 2 === 0) {
      box(
        kit.statics,
        [0.13, 0.32, 0.13],
        [stalk.position.x, y + h + 0.05, stalk.position.z],
        lambert('#7a4a2a'),
      );
    }
  }
};

/** Cachoeira descendo a serra do oeste até o poço. */
export const waterfall = (kit: Kit) => {
  const z0 = POND.z;
  // nasce no alto da serra do oeste e desce até a beira do poço
  const x0 = S(-85);
  const x1 = POND.x - POND.r + 1.6;
  const steps = 48;
  const across = 6;
  const width = 5;
  // a água passa por cima da pedra: usa o ponto mais alto em volta, senão a pedra fura a cachoeira
  const over = (x: number, z: number) =>
    Math.max(
      WATER_Y + 0.06,
      0.28 +
        Math.max(
          terrainHeight(x, z),
          terrainHeight(x - 0.5, z),
          terrainHeight(x + 0.5, z),
          terrainHeight(x, z - 0.5),
          terrainHeight(x, z + 0.5),
        ),
    );
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const x = x0 + (x1 - x0) * k;
    // abre um pouco enquanto cai
    const wide = width * (0.72 + 0.4 * k);
    for (let j = 0; j <= across; j++) {
      const z = z0 + (j / across - 0.5) * wide;
      positions.push(x, over(x, z), z);
      uvs.push(j / across, k);
      if (i > 0 && j > 0) {
        const a = (i - 1) * (across + 1) + j - 1;
        const b = a + across + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  const uniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    uNoise: shared3d.uNoise,
    uTime: shared3d.uTime,
    uDay: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uDay;
      varying vec2 vUv;
      void main() {
        // fios de água caindo, cada camada numa velocidade
        float slow = texture2D(uNoise, vec2(vUv.x * 0.9, vUv.y * 0.55 - uTime * 0.34)).r;
        float fast = texture2D(uNoise, vec2(vUv.x * 2.6 + 0.3, vUv.y * 0.42 - uTime * 0.52)).g;
        float threads = smoothstep(0.32, 0.8, slow * 0.6 + fast * 0.55);
        float foam = clamp(threads * 0.85 + smoothstep(0.8, 1.0, vUv.y) * 0.5, 0.0, 1.0);
        float light = 0.12 + 0.88 * uDay;
        vec3 col = mix(vec3(0.16, 0.34, 0.37), vec3(0.9, 0.95, 0.97), foam) * light;
        float side = smoothstep(0.0, 0.14, vUv.x + (slow - 0.5) * 0.12) * smoothstep(1.0, 0.86, vUv.x + (fast - 0.5) * 0.12);
        float ends = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        gl_FragColor = vec4(col, mix(0.55, 0.95, foam) * side * ends);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  const fall = new THREE.Mesh(geometry, material);
  fall.renderOrder = 2;
  kit.scene.add(fall);
  kit.night.hooks.push((night) => (uniforms.uDay.value = 1 - night));

  // pedras emoldurando a queda
  const rand = seeded(5);
  for (let i = 0; i < 14; i++) {
    const k = rand();
    const x = x0 + (x1 - x0) * k;
    const side = i % 2 ? 1 : -1;
    const z = z0 + side * (width / 2 + 0.6 + rand() * 1.2);
    const m = mesh(kit.statics, pick(ROCKS, i), lambert(i % 3 ? '#8f8c86' : '#77756f'), [
      x,
      Math.min(terrainHeight(x + 0.8, z), terrainHeight(x, z)) + 0.1,
      z,
    ]);
    m.scale.set(1.1 + rand() * 1.2, 0.9 + rand() * 1.3, 1.1 + rand());
    m.rotation.set(rand(), rand() * 6, rand());
  }
  // espuma e névoa lá embaixo
  const foot = new THREE.Vector3(x1 - 0.4, WATER_Y + 0.2, z0);
  let next = 0;
  kit.ticks.push((t) => {
    if (t < next) return;
    next = t + (kit.env.mobile ? 0.12 : 0.06);
    kit.particles.spawn(
      [foot.x + Math.random() * 1.2, foot.y, foot.z + (Math.random() - 0.5) * width * 0.8],
      {
        color: '#ffffff',
        velocity: [0.8 + Math.random(), 1 + Math.random() * 1.4, (Math.random() - 0.5) * 0.8],
        size: 0.22,
        grow: 2.4,
        life: 1.1,
        opacity: 0.55,
      },
    );
  });
};

/* ------------------------------------------------------------------ pontes */

export const bridges = (kit: Kit) => {
  BRIDGES.forEach((bridge) => {
    const g = new THREE.Group();
    g.position.set(bridge.x, 0, bridge.z);
    g.rotation.y = bridge.angle;
    kit.statics.add(g);
    const logs = !bridge.flat && bridge.width < 2.4;
    const step = logs ? 0.42 : 0.5;
    const deckColors = ['#a8794a', '#94683d', '#9e7044'];
    let i = 0;
    for (let along = -bridge.length / 2 + step / 2; along < bridge.length / 2; along += step, i++) {
      const y = bridgeDeck(bridge, along);
      const slope = (bridgeDeck(bridge, along + 0.1) - bridgeDeck(bridge, along - 0.1)) / 0.2;
      if (logs) {
        const log = mesh(
          g,
          shared(new THREE.CylinderGeometry(0.2, 0.2, 1, 7)),
          lambert(i % 2 ? '#7a5032' : '#86593a'),
          [0, y - 0.15, along],
        );
        log.scale.y = bridge.width;
        log.rotation.set(-Math.atan(slope), 0, Math.PI / 2, 'YXZ');
      } else {
        const plank = box(
          g,
          [bridge.width, 0.12, step * 0.88],
          [0, y - 0.06, along],
          lambert(deckColors[i % 3]),
        );
        plank.rotation.x = -Math.atan(slope);
      }
    }
    // vigas e corrimão
    const sides = [-bridge.width / 2 + 0.1, bridge.width / 2 - 0.1];
    for (const sx of sides) {
      for (let along = -bridge.length / 2; along <= bridge.length / 2 + 0.01; along += bridge.length / 4) {
        const y = bridgeDeck(bridge, along);
        if (!bridge.flat || Math.abs(along - bridge.length / 2) < 0.1) {
          box(g, [0.16, 1.1, 0.16], [sx, y + 0.45, along], lambert('#6b4423'));
        }
        // estacas descendo até o fundo
        box(g, [0.18, 2.4, 0.18], [sx, y - 1.3, along], lambert('#5a3a20'));
      }
      if (!bridge.flat) {
        const points: THREE.Vector3[] = [];
        for (let k = 0; k <= 8; k++) {
          const along = -bridge.length / 2 + (bridge.length * k) / 8;
          points.push(new THREE.Vector3(sx, bridgeDeck(bridge, along) + 0.95, along));
        }
        for (let k = 0; k < points.length - 1; k++)
          beam(g, points[k], points[k + 1], 0.12, lambert('#7a4a2a'));
      }
    }
    if (bridge.flat) boat(kit, bridge);
  });
};

const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** Barra entre dois pontos locais do pai (corrimão, ripa de cerca). */
export const beam = (
  parent: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  thickness: number,
  material: THREE.Material,
  height = thickness,
) => {
  const direction = b.clone().sub(a);
  const m = box(
    parent,
    [thickness, height, direction.length()],
    [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2],
    material,
  );
  m.quaternion.setFromUnitVectors(Z_AXIS, direction.normalize());
  return m;
};

/** Barquinho amarrado no fim do deque do lago. */
const boat = (kit: Kit, deck: (typeof BRIDGES)[number]) => {
  const g = new THREE.Group();
  const s = Math.sin(deck.angle);
  const c = Math.cos(deck.angle);
  const along = deck.length / 2 - 1.2;
  g.position.set(deck.x + s * along + c * 1.9, WATER_Y + 0.05, deck.z + c * along - s * 1.9);
  g.rotation.y = deck.angle;
  live(g);
  kit.scene.add(g);
  const hull = new THREE.Shape();
  hull.moveTo(-0.7, 0.45);
  hull.lineTo(0.7, 0.45);
  hull.lineTo(0.45, -0.1);
  hull.lineTo(-0.45, -0.1);
  hull.closePath();
  const hullGeometry = new THREE.ExtrudeGeometry(hull, { depth: 2.6, bevelEnabled: false });
  hullGeometry.translate(0, 0, -1.3);
  mesh(g, hullGeometry, lambert('#d9534f'));
  box(g, [1.2, 0.06, 0.5], [0, 0.35, 0.3], lambert('#f4e3c1'));
  box(g, [1.2, 0.06, 0.4], [0, 0.35, -0.7], lambert('#f4e3c1'));
  const oar = box(g, [0.08, 0.08, 2.2], [0.5, 0.5, -0.2], lambert('#8a5a34'));
  oar.rotation.y = 0.4;
  kit.ticks.push((t) => {
    g.position.y = WATER_Y + 0.05 + Math.sin(t * 1.4) * 0.05;
    g.rotation.z = Math.sin(t * 1.1) * 0.04;
  });
  kit.obstacles.push({ x: g.position.x, z: g.position.z, r: 1.2 });
};

/* ------------------------------------------------------------------ cercas */

/** Cerca de madeira passando pelos pontos (com colisão). */
export const fence = (kit: Kit, points: [number, number][], color = '#8a5a34', walls = true) => {
  const post = lambert('#6b4423');
  const rail = lambert(color);
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const length = Math.hypot(bx - ax, bz - az);
    const count = Math.max(1, Math.round(length / 2.2));
    let prev: THREE.Vector3 | null = null;
    for (let k = 0; k <= count; k++) {
      const x = ax + ((bx - ax) * k) / count;
      const z = az + ((bz - az) * k) / count;
      const y = terrainHeight(x, z);
      box(kit.statics, [0.18, 1.3, 0.18], [x, y + 0.55, z], post);
      const top = new THREE.Vector3(x, y + 0.95, z);
      if (prev) {
        beam(kit.statics, prev, top, 0.09, rail, 0.16);
        beam(kit.statics, prev.clone().setY(prev.y - 0.45), top.clone().setY(top.y - 0.45), 0.09, rail, 0.16);
      }
      prev = top;
    }
    if (walls) kit.walls.push({ ax, az, bx, bz });
  }
};

export type Side = 'n' | 's' | 'e' | 'w';

/** Curral retangular com uma porteira aberta. */
export const pen = (
  kit: Kit,
  rect: { x: number; z: number; w: number; d: number },
  gate: Side,
  gap = 2.8,
) => {
  const x0 = rect.x - rect.w / 2;
  const x1 = rect.x + rect.w / 2;
  const z0 = rect.z - rect.d / 2;
  const z1 = rect.z + rect.d / 2;
  const sides: Record<Side, [[number, number], [number, number]]> = {
    n: [
      [x0, z0],
      [x1, z0],
    ],
    e: [
      [x1, z0],
      [x1, z1],
    ],
    s: [
      [x1, z1],
      [x0, z1],
    ],
    w: [
      [x0, z1],
      [x0, z0],
    ],
  };
  (Object.keys(sides) as Side[]).forEach((side) => {
    const [[ax, az], [bx, bz]] = sides[side];
    if (side !== gate) {
      fence(kit, [
        [ax, az],
        [bx, bz],
      ]);
      return;
    }
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const length = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / length;
    const uz = (bz - az) / length;
    const g1: [number, number] = [mx - (ux * gap) / 2, mz - (uz * gap) / 2];
    const g2: [number, number] = [mx + (ux * gap) / 2, mz + (uz * gap) / 2];
    fence(kit, [[ax, az], g1]);
    fence(kit, [g2, [bx, bz]]);
    // porteira aberta pra fora
    const y = terrainHeight(g1[0], g1[1]);
    const swing = new THREE.Group();
    swing.position.set(g1[0], y, g1[1]);
    swing.rotation.y = Math.atan2(ux, uz) - Math.PI / 2 - 1.2;
    kit.statics.add(swing);
    for (const h of [0.45, 0.95]) box(swing, [gap * 0.9, 0.14, 0.08], [gap * 0.45, h, 0], lambert('#c9a46b'));
    const brace = box(swing, [gap, 0.1, 0.07], [gap * 0.45, 0.7, 0], lambert('#c9a46b'));
    brace.rotation.z = 0.3;
  });
};

/* ----------------------------------------------------------------- plantas */

const BLOB = shared(new THREE.IcosahedronGeometry(1, 2));

export const pine = (kit: Kit, x: number, z: number, scale = 1) => {
  kit.forest.add('pinheiro', x, terrainHeight(x, z), z, scale);
  kit.obstacles.push({ x, z, r: 0.5 * scale });
};

export const roundTree = (kit: Kit, x: number, z: number, scale = 1, fruit = false, seed = 0) => {
  const kind = fruit ? (seed % 2 ? 'laranjeira' : 'macieira') : seed % 5 < 2 ? 'frondosa' : 'arvore';
  kit.forest.add(kind, x, terrainHeight(x, z), z, scale);
  kit.obstacles.push({ x, z, r: 0.55 * scale });
};

/** Ipê roxo florido, com pétalas caindo. */
export const ipe = (kit: Kit, x: number, z: number, scale = 1) => {
  const y = terrainHeight(x, z);
  kit.forest.add('ipe', x, y, z, scale);
  // pétalas caídas em volta do tronco
  const rand = seeded(Math.round(Math.abs(x * 13 + z * 7)) + 77);
  const petals = new THREE.InstancedMesh(
    shared(new THREE.CircleGeometry(0.09, 5)),
    new THREE.MeshLambertMaterial(),
    kit.env.mobile ? 70 : 150,
  );
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const spin = new THREE.Euler();
  const tones = ['#b06ad8', '#c98be6', '#9a4fc9'].map((c) => new THREE.Color(c));
  for (let i = 0; i < petals.count; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 3.6 * scale;
    const px = x + Math.cos(a) * r;
    const pz = z + Math.sin(a) * r;
    turn.setFromEuler(spin.set(-Math.PI / 2 + (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5, rand() * 6));
    matrix.compose(new THREE.Vector3(px, terrainHeight(px, pz) + 0.05, pz), turn, new THREE.Vector3(1, 1, 1));
    petals.setMatrixAt(i, matrix);
    petals.setColorAt(i, tones[i % 3]);
  }
  petals.computeBoundingSphere();
  kit.scene.add(petals);
  kit.obstacles.push({ x, z, r: 0.7 * scale });
  let next = 0;
  kit.ticks.push((t) => {
    if (t < next) return;
    next = t + 0.45;
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 2.6 * scale;
    kit.particles.spawn([x + Math.cos(a) * r, y + 4.2 * scale, z + Math.sin(a) * r], {
      color: Math.random() > 0.5 ? '#c98be6' : '#b06ad8',
      velocity: [0.4 + Math.random() * 0.3, -0.9, 0.2],
      size: 0.09,
      life: 4,
    });
  });
};

export const bush = (kit: Kit, x: number, z: number, scale = 1, flowers = false) => {
  kit.forest.add(flowers ? 'florido' : 'arbusto', x, terrainHeight(x, z), z, scale);
  kit.obstacles.push({ x, z, r: 0.6 * scale });
};

export const rock = (kit: Kit, x: number, z: number, scale = 1, solidRock = true) => {
  const m = mesh(
    kit.statics,
    pick(ROCKS, Math.round(Math.abs(x * 3 + z))),
    lambert(scale > 1.2 ? '#8b8984' : '#9d9a92'),
    [x, terrainHeight(x, z) + 0.15 * scale, z],
  );
  m.scale.set(scale, scale * 0.65, scale * 0.9);
  m.rotation.y = x * 3 + z;
  if (solidRock) kit.obstacles.push({ x, z, r: scale * 0.8 });
};

/** Florzinhas do campo: cinco pétalas abertas em cima de um cabinho, balançando no vento. */
export const meadow = (kit: Kit, flowers: [number, number][]) => {
  const position: number[] = [];
  const color: number[] = [];
  const triangle = (points: number[], tone: number) => {
    position.push(...points);
    for (let i = 0; i < 3; i++) color.push(tone, tone, tone);
  };
  // cabinho (cor negativa = verde, no shader)
  triangle([-0.015, 0, 0, 0.015, 0, 0, 0, 0.36, 0], -1);
  triangle([0, 0, -0.015, 0, 0, 0.015, 0, 0.36, 0], -1);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const b = a + 0.95;
    const m = (a + b) / 2;
    const at = (angle: number, r: number, y: number) => [Math.cos(angle) * r, y, Math.sin(angle) * r];
    triangle([0, 0.35, 0, ...at(b, 0.1, 0.385), ...at(a, 0.1, 0.385)], 0.86);
    triangle([...at(a, 0.1, 0.385), ...at(b, 0.1, 0.385), ...at(m, 0.155, 0.38)], 1);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const b = a + Math.PI / 2;
    const r = 0.045;
    triangle([0, 0.41, 0, Math.cos(b) * r, 0.385, Math.sin(b) * r, Math.cos(a) * r, 0.385, Math.sin(a) * r], -2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute('tone', new THREE.Float32BufferAttribute(color.filter((_, i) => i % 3 === 0), 1));
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shared3d.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tone;\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (tone < -1.5) vColor = vec3(0.95, 0.62, 0.1);
        else if (tone < 0.0) vColor = vec3(0.1, 0.2, 0.05);
        else vColor *= tone;
        transformed.xz += vec2(0.09, 0.05) * sin(uTime * 1.9 + instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2]) * position.y;`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);\nvec3 nonPerturbedNormal = normal;',
    );
  };
  material.customProgramCacheKey = () => 'sitio-flor';
  const palette = ['#e58fb5', '#f0c04a', '#f6f1e6', '#b9a3ea', '#ee9a5f', '#f6f1e6'].map(
    (c) => new THREE.Color(c),
  );
  // um grupo por quarteirão: só desenha as flores que estão na tela
  const cells = new Map<string, [number, number, number][]>();
  flowers.forEach(([x, z], i) => {
    const key = `${Math.floor(x / 90)}:${Math.floor(z / 90)}`;
    cells.set(key, [...(cells.get(key) ?? []), [x, z, i]]);
  });
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  cells.forEach((list) => {
    const patch = new THREE.InstancedMesh(shared(geometry), material, list.length);
    list.forEach(([x, z, i], n) => {
      quaternion.setFromAxisAngle(up, i);
      const size = 1 + ((i * 0.618) % 1) * 0.7;
      matrix.compose(
        new THREE.Vector3(x, terrainHeight(x, z) - 0.02, z),
        quaternion,
        new THREE.Vector3(size, size, size),
      );
      patch.setMatrixAt(n, matrix);
      patch.setColorAt(n, palette[i % palette.length]);
    });
    patch.computeBoundingSphere();
    patch.matrixAutoUpdate = false;
    kit.scene.add(patch);
  });
};

export type Crop = 'milho' | 'girassol' | 'abobora';

/** Roça com fileiras de terra arada. */
export const field = (kit: Kit, rect: { x: number; z: number; w: number; d: number }, crop: Crop) => {
  const rows = Math.floor(rect.d / 1.3);
  const perRow = Math.floor(rect.w / 1.1);
  for (let r = 0; r < rows; r++) {
    const z = rect.z - rect.d / 2 + 0.65 + r * 1.3;
    for (let i = 0; i < perRow; i++) {
      const x = rect.x - rect.w / 2 + 0.55 + i * 1.1;
      const y = terrainHeight(x, z);
      box(kit.statics, [1.15, 0.22, 0.7], [x, y + 0.05, z], lambert('#7a4e2e'));
      const g = new THREE.Group();
      g.position.set(x, y + 0.15, z);
      g.rotation.y = (i * 1.7 + r) % 6;
      kit.statics.add(g);
      if (crop === 'milho') {
        box(g, [0.1, 2.1, 0.1], [0, 1.05, 0], lambert('#6fae3a'));
        for (const [h, a] of [
          [0.7, 0],
          [1.2, 2.1],
          [1.6, 4.2],
        ]) {
          const leaf = box(
            g,
            [0.7, 0.04, 0.16],
            [Math.cos(a) * 0.3, h, Math.sin(a) * 0.3],
            lambert('#7fbf45'),
          );
          leaf.rotation.set(0, -a, 0.5);
        }
        box(g, [0.16, 0.42, 0.16], [0.12, 1.3, 0], lambert('#f2cf5b'));
        box(g, [0.06, 0.25, 0.06], [0, 2.2, 0], lambert('#d8b85a'));
      } else if (crop === 'girassol') {
        g.rotation.y = 0;
        box(g, [0.09, 1.9, 0.09], [0, 0.95, 0], lambert('#5d9a35'));
        box(g, [0.5, 0.04, 0.18], [0.2, 0.9, 0], lambert('#6fae3a'));
        const flower = new THREE.Group();
        flower.position.set(0, 1.95, 0.08);
        flower.rotation.x = -0.25;
        g.add(flower);
        const petals = mesh(
          flower,
          shared(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 10)),
          lambert('#ffcf33'),
        );
        petals.rotation.x = Math.PI / 2;
        const center = mesh(
          flower,
          shared(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 8)),
          lambert('#6b3f1d'),
          [0, 0, 0.03],
        );
        center.rotation.x = Math.PI / 2;
      } else {
        const pumpkin = mesh(g, BLOB, lambert(i % 4 === 1 ? '#f7a440' : '#f08a24'), [0, 0.28, 0]);
        pumpkin.scale.set(0.45, 0.34, 0.45);
        box(g, [0.06, 0.2, 0.06], [0, 0.66, 0], lambert('#5d7a2a'));
        const leaf = box(g, [0.5, 0.04, 0.4], [0.4, 0.12, 0.2], lambert('#5d9a35'));
        leaf.rotation.y = 0.6;
      }
    }
  }
  if (crop !== 'abobora') {
    // a roça alta não deixa atravessar: cerca invisível em volta
    kit.walls.push(
      { ax: rect.x - rect.w / 2, az: rect.z - rect.d / 2, bx: rect.x + rect.w / 2, bz: rect.z - rect.d / 2 },
      { ax: rect.x + rect.w / 2, az: rect.z - rect.d / 2, bx: rect.x + rect.w / 2, bz: rect.z + rect.d / 2 },
      { ax: rect.x + rect.w / 2, az: rect.z + rect.d / 2, bx: rect.x - rect.w / 2, bz: rect.z + rect.d / 2 },
      { ax: rect.x - rect.w / 2, az: rect.z + rect.d / 2, bx: rect.x - rect.w / 2, bz: rect.z - rect.d / 2 },
    );
  }
};

/** Pedra-caminho no meio do gramado (decoração). */
export const steppingStones = (kit: Kit, points: [number, number][]) => {
  points.forEach(([x, z], i) => {
    const m = mesh(
      kit.statics,
      shared(new THREE.CylinderGeometry(0.45, 0.5, 0.15, 7)),
      lambert(i % 2 ? '#b5b0a5' : '#a7a297'),
      [x, groundHeight(x, z) + 0.04, z],
    );
    m.rotation.y = i;
  });
};

export const glowStone = (kit: Kit, x: number, z: number, color: string) =>
  box(kit.statics, [0.2, 0.2, 0.2], [x, terrainHeight(x, z) + 0.15, z], glow(color));

/** Folhinhas e espuma descendo o riacho com a correnteza. */
const driftingBits = (kit: Kit) => {
  const cumulative = [0];
  for (let i = 1; i < STREAM_PATH.length; i++) {
    const [ax, az] = STREAM_PATH[i - 1];
    const [bx, bz] = STREAM_PATH[i];
    cumulative.push(cumulative[i - 1] + Math.hypot(bx - ax, bz - az));
  }
  const total = cumulative[cumulative.length - 1];
  const count = kit.env.mobile ? 36 : 60;
  const bits = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.28, 0.03, 0.2),
    new THREE.MeshLambertMaterial(),
    count,
  );
  const colors = ['#ffffff', '#e8f6ff', '#7fbf45', '#d9a441', '#ffffff', '#b56cf0'].map(
    (c) => new THREE.Color(c),
  );
  const seeds = Array.from({ length: count }, (_, i) => ({
    start: (i / count) * total,
    across: (Math.random() - 0.5) * 1.6 * STREAM_HALF,
    speed: 1.6 + Math.random() * 0.8,
    spin: Math.random() * 6,
    scale: i % 6 < 2 ? 0.7 + Math.random() * 0.6 : 1,
  }));
  seeds.forEach((_, i) => bits.setColorAt(i, colors[i % colors.length]));
  bits.frustumCulled = false;
  kit.scene.add(bits);
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  let segment = 0;
  kit.ticks.push((t) => {
    seeds.forEach((seed, i) => {
      const d = (seed.start + t * seed.speed) % total;
      segment = 0;
      let lo = 0;
      let hi = cumulative.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (cumulative[mid] <= d) lo = mid;
        else hi = mid;
      }
      segment = lo;
      const [ax, az] = STREAM_PATH[segment];
      const [bx, bz] = STREAM_PATH[segment + 1];
      const k = (d - cumulative[segment]) / (cumulative[segment + 1] - cumulative[segment] || 1);
      const tx = bx - ax;
      const tz = bz - az;
      const length = Math.hypot(tx, tz) || 1;
      const wobble = Math.sin(t * 1.3 + i) * 0.25;
      position.set(
        ax + tx * k + (-tz / length) * (seed.across + wobble),
        WATER_Y + 0.04,
        az + tz * k + (tx / length) * (seed.across + wobble),
      );
      quaternion.setFromEuler(euler.set(0, seed.spin + t * 0.6, 0));
      matrix.compose(position, quaternion, scale.setScalar(seed.scale));
      bits.setMatrixAt(i, matrix);
    });
    bits.instanceMatrix.needsUpdate = true;
  });
};

/** Salgueiro-chorão: fica lindo na beira d'água, com os galhos caindo. */
export const willow = (kit: Kit, x: number, z: number, scale = 1) => {
  kit.forest.add('salgueiro', x, terrainHeight(x, z), z, scale);
  kit.obstacles.push({ x, z, r: 0.45 * scale });
};
