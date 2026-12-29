import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { terrainHeight } from './terrain';
import { softDotTexture, softGlowTexture } from './textures';
import { KIND, paintedMaterial } from './surface';
import type { Forest } from './forest';

/**
 * Peças básicas do sítio: materiais, caixinhas, partículas, colisão e o
 * "kit" que todas as construções recebem.
 */

/** Animação que roda a cada quadro. `t` é o tempo total em segundos. */
export type Tick = (t: number, dt: number) => void;

export interface Obstacle {
  x: number;
  z: number;
  r: number;
}

/** Parede reta (cerca, parede de casa): ninguém atravessa. */
export interface Wall {
  ax: number;
  az: number;
  bx: number;
  bz: number;
}

/** Uma luminária do sítio. As luzes de verdade são poucas e vão pra mais perto da pessoa. */
export interface Lamp {
  position: THREE.Vector3;
  color: THREE.Color;
  base: number;
  distance: number;
}

/** Área coberta por piso, casa ou pedra: ali não nasce grama. */
export interface Cover {
  /** Do mundo pro quadrado de 1 x 1 da peça. */
  inverse: THREE.Matrix4;
  x: number;
  z: number;
  r: number;
}

export interface Night {
  /** Lâmpadas: apagadas de dia, acesas de noite. */
  bulbs: THREE.MeshBasicMaterial;
  /** Janelas das casas. */
  windows: THREE.MeshBasicMaterial;
  /** Brilho em volta das lâmpadas (um material só pra todos). */
  halo: THREE.SpriteMaterial;
  halos: THREE.Sprite[];
  lamps: Lamp[];
  /** Lâmpadas coloridas (parque): cada cor é um material que acende de noite. */
  glows: Map<string, { material: THREE.MeshBasicMaterial; on: THREE.Color; off: THREE.Color }>;
  /** Círculos de luz no chão em volta das lâmpadas (viram uma malha só). */
  pools: { x: number; z: number; r: number; color: THREE.Color }[];
  poolMaterial: THREE.MeshBasicMaterial;
  hooks: ((night: number) => void)[];
}

export interface Kit {
  scene: THREE.Scene;
  /** O que nunca se mexe vai aqui e vira poucas malhas no fim (fica leve no celular). */
  statics: THREE.Group;
  /** Árvores e arbustos: instanciados, com versão de perto e de longe. */
  forest: Forest;
  covers: Cover[];
  /** Pedaços da malha estática (pra trocar o material de quem fica na frente da câmera). */
  chunks: THREE.Mesh[];
  ticks: Tick[];
  obstacles: Obstacle[];
  walls: Wall[];
  particles: Particles;
  time: { value: number };
  /** 0 = dia, 1 = noite; `dusk` = quanto é pôr do sol. Atualizado pelo motor a cada quadro. */
  env: { night: number; dusk: number; mobile: boolean };
  night: Night;
}

export const createKit = (scene: THREE.Scene, mobile: boolean, forest: Forest): Kit => {
  const statics = new THREE.Group();
  scene.add(statics);
  return {
    scene,
    statics,
    forest,
    covers: [],
    chunks: [],
    ticks: [],
    obstacles: [],
    walls: [],
    particles: new Particles(scene),
    time: { value: 0 },
    env: { night: 0, dusk: 0, mobile },
    night: {
      bulbs: new THREE.MeshBasicMaterial({ color: '#8a7b58' }),
      windows: new THREE.MeshBasicMaterial({ color: '#4a5a6e' }),
      halo: new THREE.SpriteMaterial({
        map: softGlowTexture(255, 214, 150),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      }),
      halos: [],
      lamps: [],
      glows: new Map(),
      pools: [],
      poolMaterial: new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        fog: true,
      }),
      hooks: [],
    },
  };
};

const BULB_OFF = new THREE.Color('#9a8a62');
const BULB_ON = new THREE.Color('#ffe7a3');
const WINDOW_OFF = new THREE.Color('#51637a');
const WINDOW_ON = new THREE.Color('#ffcf7a');

/** Acende (ou apaga) tudo que depende da noite. */
export const applyNight = (kit: Kit, night: number) => {
  kit.env.night = night;
  kit.night.bulbs.color.lerpColors(BULB_OFF, BULB_ON, Math.min(1, night * 1.6));
  kit.night.windows.color.lerpColors(WINDOW_OFF, WINDOW_ON, Math.min(1, night * 1.3));
  // as lâmpadas só acendem quando já escureceu de verdade (no pôr do sol ficam apagadas)
  const lit = Math.max(0, Math.min(1, (night - 0.25) / 0.45));
  kit.night.halo.opacity = lit * 0.85;
  kit.night.halos.forEach((sprite) => (sprite.visible = lit > 0.02));
  kit.night.poolMaterial.opacity = lit * 0.7;
  kit.night.glows.forEach(({ material, on, off }) => material.color.lerpColors(off, on, lit));
  PARTY.color.setScalar(0.5 + 0.5 * lit);
  kit.night.hooks.forEach((hook) => hook(night));
};

/* ---------------------------------------------------------------- materiais */

const materials = new Map<string, THREE.Material>();

/** Material fosco. As curvas saem lisas; as caixas continuam com quina. */
export const lambert = (color: string, emissive?: string, intensity = 1) => {
  const key = `l:${color}:${emissive ?? ''}:${intensity}`;
  let material = materials.get(key);
  if (!material) {
    material = new THREE.MeshLambertMaterial({
      color,
      emissive: emissive ?? '#000000',
      emissiveIntensity: intensity,
    });
    materials.set(key, material);
  }
  return material;
};

/** Material que brilha sozinho, sem luz (telas, chamas, cristais). */
export const glow = (color: string, opacity = 1) => {
  const key = `g:${color}:${opacity}`;
  let material = materials.get(key);
  if (!material) {
    material = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    });
    if (opacity === 1) material.userData.glow = new THREE.Color(color);
    materials.set(key, material);
  }
  return material;
};

export const disposeMaterials = () => {
  materials.forEach((material) => material.dispose());
  materials.clear();
};

/* ------------------------------------------------------------- utilidades */

const BOX = new THREE.BoxGeometry(1, 1, 1);
const SHARED = new Set<THREE.BufferGeometry>([BOX]);
/** Geometria reaproveitada por muita gente (não é descartada no merge). */
export const shared = <T extends THREE.BufferGeometry>(geometry: T) => {
  SHARED.add(geometry);
  return geometry;
};

export const box = (
  parent: THREE.Object3D,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
) => {
  const m = new THREE.Mesh(BOX, material);
  m.scale.set(...size);
  m.position.set(...position);
  parent.add(m);
  return m;
};

const SOFT = new Map<string, THREE.BufferGeometry>();

/**
 * Caixa de cantos arredondados (gente e bichos). Recebe os mesmos valores de
 * `box` e também tem 1 x 1 x 1 de tamanho, então dá pra trocar uma pela outra.
 */
/**
 * Cópia só com posição e normal. (O `clone()` da three remonta a forma do zero
 * antes de copiar, e o sítio copia milhares de peças.)
 */
const copyOf = (source: THREE.BufferGeometry) => {
  const copy = new THREE.BufferGeometry();
  const { position, normal } = source.attributes;
  copy.setAttribute('position', position.clone() as THREE.BufferAttribute);
  if (normal) copy.setAttribute('normal', normal.clone() as THREE.BufferAttribute);
  if (source.index) copy.setIndex(source.index);
  return copy;
};

export const softBox = (
  parent: THREE.Object3D,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
) => {
  const [w, h, d] = size;
  const small = Math.min(w, h, d);
  // detalhe miudinho (olho, dente) não ganha nada com canto redondo
  if (small < 0.045) return box(parent, size, position, material);
  // tamanhos parecidos dividem o mesmo modelo: a diferença no canto nem se vê
  const key = size.map((v) => Math.round(Math.log(v) * 8)).join(':');
  let geometry = SOFT.get(key);
  if (!geometry) {
    const rounded = new RoundedBoxGeometry(w, h, d, small > 0.3 ? 2 : 1, small * 0.34);
    geometry = shared(copyOf(rounded).scale(1 / w, 1 / h, 1 / d));
    SOFT.set(key, geometry);
  }
  const m = new THREE.Mesh(geometry, material);
  m.scale.set(...size);
  m.position.set(...position);
  parent.add(m);
  return m;
};

export const mesh = (
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number] = [0, 0, 0],
) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...position);
  parent.add(m);
  return m;
};

/** Gira o objeto pra "olhar" (com a frente +z) para o ponto. */
export const faceTo = (object: THREE.Object3D, x: number, z: number) => {
  object.rotation.y = Math.atan2(x - object.position.x, z - object.position.z);
};

/** Gerador aleatório com semente: o sítio nasce sempre igual. */
export const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

/** Marca um pedaço que se mexe (não entra na malha estática). */
export const live = <T extends THREE.Object3D>(object: T) => {
  object.userData.live = true;
  return object;
};

/**
 * Grupo plantado no chão. Por padrão é estático (vira parte da malha
 * única no fim); `live` deixa ele solto pra animar.
 */
export const group = (kit: Kit, x: number, z: number, options: { live?: boolean; lift?: number } = {}) => {
  const g = new THREE.Group();
  g.position.set(x, terrainHeight(x, z) + (options.lift ?? 0), z);
  if (options.live) {
    live(g);
    kit.scene.add(g);
  } else kit.statics.add(g);
  return g;
};

const tmp = new THREE.Vector3();
/** Ponto local de um grupo em coordenadas do mundo. */
export const toWorld = (g: THREE.Object3D, x: number, z: number, y = 0) => {
  g.updateMatrixWorld(true);
  return g.localToWorld(tmp.set(x, y, z)).clone();
};

/** Marca um retângulo do chão onde a grama não nasce. */
export const covered = (kit: Kit, x: number, z: number, w: number, d: number, angle = 0) => {
  const matrix = new THREE.Matrix4().makeRotationY(angle).scale(new THREE.Vector3(w, 1, d)).setPosition(x, 0, z);
  kit.covers.push({ inverse: matrix.invert(), x, z, r: Math.hypot(w, d) / 2 });
};

/** Obstáculo redondo num ponto local do grupo. */
export const solid = (kit: Kit, g: THREE.Object3D, x: number, z: number, r: number) => {
  const p = toWorld(g, x, z);
  kit.obstacles.push({ x: p.x, z: p.z, r });
};

/** Paredes ligando pontos locais do grupo. */
export const wallPath = (kit: Kit, g: THREE.Object3D, points: [number, number][], closed = false) => {
  const world = points.map(([x, z]) => toWorld(g, x, z));
  const count = closed ? world.length : world.length - 1;
  for (let i = 0; i < count; i++) {
    const a = world[i];
    const b = world[(i + 1) % world.length];
    kit.walls.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z });
  }
};

/** Retângulo sólido (casa, celeiro): 4 paredes. */
export const wallRect = (kit: Kit, g: THREE.Object3D, w: number, d: number, cx = 0, cz = 0) =>
  wallPath(
    kit,
    g,
    [
      [cx - w / 2, cz - d / 2],
      [cx + w / 2, cz - d / 2],
      [cx + w / 2, cz + d / 2],
      [cx - w / 2, cz + d / 2],
    ],
    true,
  );

/** Base de pedra que entra no chão, pra construção não flutuar na ladeira. */
export const footing = (g: THREE.Object3D, w: number, d: number, color = '#8d8478', top = 0.18) =>
  box(g, [w, 2 + top, d], [0, top - (2 + top) / 2, 0], lambert(color));

/** Brilho em volta de uma lâmpada (aparece de noite). */
export const halo = (kit: Kit, parent: THREE.Object3D, position: [number, number, number], size = 1.6) => {
  const sprite = new THREE.Sprite(kit.night.halo);
  sprite.position.set(...position);
  sprite.scale.setScalar(size);
  sprite.visible = false;
  parent.add(sprite);
  kit.night.halos.push(sprite);
  return sprite;
};

/** Luz de verdade (poucas, porque pesam). Só acende de noite. */
export const nightLight = (
  kit: Kit,
  parent: THREE.Object3D,
  position: [number, number, number],
  color = '#ffc977',
  intensity = 9,
  distance = 14,
) => {
  const spot = toWorld(parent, position[0], position[2], position[1]);
  kit.night.lamps.push({
    position: spot.clone(),
    color: new THREE.Color(color),
    base: intensity * 3.2,
    distance: distance * 1.3,
  });
  lightPool(kit, spot.x, spot.z, Math.min(7, distance * 0.42), color, 0.4);
};

/**
 * As luzes de verdade da noite. O número delas nunca muda: acender ou apagar
 * uma luz nova obrigaria a placa de vídeo a recompilar todos os materiais, e
 * era isso que congelava a tela ao anoitecer. Elas passam de um poste pro
 * outro conforme a pessoa anda.
 */
export class LampPool {
  private lights: THREE.PointLight[];
  private wanted: (Lamp | null)[];
  private current: (Lamp | null)[];
  private next = 0;

  constructor(
    private kit: Kit,
    count: number,
  ) {
    this.lights = Array.from({ length: count }, () => {
      // queda física (decay 2): o clarão some suave, sem círculo duro no chão
      const light = new THREE.PointLight('#ffc977', 0, 18, 2);
      kit.scene.add(light);
      return light;
    });
    this.wanted = this.lights.map(() => null);
    this.current = this.lights.map(() => null);
  }

  update(t: number, dt: number, x: number, z: number) {
    const lit = Math.max(0, Math.min(1, (this.kit.env.night - 0.25) / 0.45));
    if (t > this.next) {
      this.next = t + 0.3;
      const away = (lamp: Lamp) => Math.hypot(lamp.position.x - x, lamp.position.z - z);
      const nearest = lit
        ? [...this.kit.night.lamps].sort((a, b) => away(a) - away(b)).slice(0, this.lights.length)
        : [];
      // quem já está acesa fica onde está; as outras vão pros postes que faltam
      const missing = nearest.filter((lamp) => !this.wanted.includes(lamp));
      this.wanted = this.wanted.map((lamp) => (lamp && nearest.includes(lamp) ? lamp : (missing.shift() ?? null)));
    }
    this.lights.forEach((light, i) => {
      const lamp = this.wanted[i];
      if (this.current[i] !== lamp) {
        // apaga antes de mudar de lugar
        light.intensity -= Math.max(0.5, light.intensity) * Math.min(1, dt * 8);
        if (light.intensity > 0.4) return;
        light.intensity = 0;
        this.current[i] = lamp;
        if (lamp) {
          light.position.copy(lamp.position);
          light.color.copy(lamp.color);
          light.distance = lamp.distance;
        }
      }
      const goal = lamp ? lamp.base * lit : 0;
      light.intensity += (goal - light.intensity) * Math.min(1, dt * 5);
    });
  }
}

/** Lâmpada colorida que fica apagadinha de dia e acende de noite. */
export const nightGlow = (kit: Kit, color: string) => {
  let entry = kit.night.glows.get(color);
  if (!entry) {
    const on = new THREE.Color(color);
    const off = on.clone().lerp(new THREE.Color('#8f8a80'), 0.55).multiplyScalar(0.85);
    entry = { material: new THREE.MeshBasicMaterial({ color: off }), on, off };
    // na hora de juntar as malhas, todas as cores viram um material só (cor no vértice)
    entry.material.userData.party = on;
    kit.night.glows.set(color, entry);
  }
  return entry.material;
};

/** Círculo de luz quente no chão (de noite), sem custo de luz de verdade. */
export const lightPool = (kit: Kit, x: number, z: number, r = 4.5, color = '#ffb866', strength = 0.55) => {
  kit.night.pools.push({ x, z, r, color: new THREE.Color(color).multiplyScalar(strength) });
};

/** Monta todos os círculos de luz numa malha só, colada no relevo. */
export const buildPools = (kit: Kit, height: (x: number, z: number) => number) => {
  const RINGS = 6;
  const SEGMENTS = 20;
  const positions: number[] = [];
  const colors: number[] = [];
  const index: number[] = [];
  kit.night.pools.forEach(({ x, z, r, color }) => {
    const start = positions.length / 3;
    positions.push(x, height(x, z) + 0.07, z);
    colors.push(color.r, color.g, color.b);
    for (let ring = 1; ring <= RINGS; ring++) {
      const k = ring / RINGS;
      // queda suave tipo gaussiana: forte no meio, some na borda
      const fade = Math.exp(-k * k * 3.2) * (1 - k * k);
      for (let s = 0; s < SEGMENTS; s++) {
        const a = (s / SEGMENTS) * Math.PI * 2;
        const px = x + Math.cos(a) * r * k;
        const pz = z + Math.sin(a) * r * k;
        positions.push(px, height(px, pz) + 0.07, pz);
        colors.push(color.r * fade, color.g * fade, color.b * fade);
      }
    }
    for (let s = 0; s < SEGMENTS; s++) {
      const n = (s + 1) % SEGMENTS;
      index.push(start, start + 1 + n, start + 1 + s);
    }
    for (let ring = 1; ring < RINGS; ring++) {
      const a0 = start + 1 + (ring - 1) * SEGMENTS;
      const b0 = start + 1 + ring * SEGMENTS;
      for (let s = 0; s < SEGMENTS; s++) {
        const n = (s + 1) % SEGMENTS;
        index.push(a0 + s, a0 + n, b0 + s, a0 + n, b0 + n, b0 + s);
      }
    }
  });
  if (!positions.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  const pools = new THREE.Mesh(geometry, kit.night.poolMaterial);
  pools.renderOrder = 2;
  kit.night.hooks.push((night) => (pools.visible = night > 0.25));
  kit.scene.add(pools);
};

/**
 * Troca os brilhos das lâmpadas paradas (postes, casas, brinquedos) por uma
 * malha só de "cartõezinhos" virados pra câmera: dezenas de sprites viram
 * uma chamada de desenho.
 */
export const buildHalos = (kit: Kit) => {
  kit.scene.updateMatrixWorld(true);
  const isStatic = (object: THREE.Object3D) => {
    for (let o: THREE.Object3D | null = object.parent; o; o = o.parent) {
      if (o.userData.live) return false;
      if (o === kit.statics) return true;
    }
    return false;
  };
  const still = kit.night.halos.filter(isStatic);
  if (!still.length) return;
  const centers: number[] = [];
  const corners: number[] = [];
  const index: number[] = [];
  const point = new THREE.Vector3();
  still.forEach((sprite, i) => {
    sprite.getWorldPosition(point);
    const size = sprite.scale.x;
    for (const [cx, cy] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ]) {
      centers.push(point.x, point.y, point.z);
      corners.push(cx * size, cy * size);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    sprite.removeFromParent();
  });
  kit.night.halos = kit.night.halos.filter((sprite) => !still.includes(sprite));
  const geometry = new THREE.BufferGeometry();
  // "position" é o centro (pro frustum culling funcionar), "corner" abre o cartão
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(centers, 3));
  geometry.setAttribute('corner', new THREE.Float32BufferAttribute(corners, 2));
  geometry.setIndex(index);
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    { map: { value: kit.night.halo.map }, opacity: { value: 0 } },
  ]);
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: true,
    vertexShader: /* glsl */ `
      attribute vec2 corner;
      varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        mvPosition.xy += corner;
        vUv = corner / max(abs(corner.x) * 2.0, 0.0001) + 0.5;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float opacity;
      varying vec2 vUv;
      #include <fog_pars_fragment>
      void main() {
        vec4 tex = texture2D(map, vUv);
        float fade = 1.0;
        #ifdef USE_FOG
          fade = 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
        #endif
        gl_FragColor = vec4(tex.rgb, tex.a * opacity * fade);
        #include <colorspace_fragment>
      }
    `,
  });
  const halos = new THREE.Mesh(geometry, material);
  halos.frustumCulled = false;
  halos.renderOrder = 4;
  kit.scene.add(halos);
  kit.night.hooks.push(() => {
    uniforms.opacity.value = kit.night.halo.opacity;
    halos.visible = kit.night.halo.opacity > 0.01;
  });
};

/** Malha instanciada a partir de um modelinho (só peças foscas e lisas). */
export const instancedFrom = (template: THREE.Object3D, count: number) => {
  const flat = flatten(template);
  const part = flat.children[0] as THREE.Mesh;
  const instanced = new THREE.InstancedMesh(part.geometry, part.material, count);
  instanced.frustumCulled = false;
  return instanced;
};

/* ------------------------------------------------------ malha estática */

/** Um material só pra tudo que é fosco e liso: a cor vai em cada vértice. */
const PAINTED = paintedMaterial(false);
/** O mesmo, mas some (pontilhado) quando fica entre a câmera e o boneco. */
const PAINTED_PEEK = paintedMaterial(true);
/** Todas as lampadinhas coloridas juntas: a cor vai no vértice, o brilho acende de noite. */
const PARTY = new THREE.MeshBasicMaterial({ vertexColors: true, color: '#808080' });

/** Tudo que brilha sozinho e não muda (telas, puxadores, cristais): cor no vértice também. */
const UNLIT = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Telhado: as águas ganham fileiras de telha. */
export const roofed = <T extends THREE.Object3D>(object: T) => {
  object.userData.roof = true;
  return object;
};

const isPlain = (material: THREE.Material): material is THREE.MeshLambertMaterial =>
  material instanceof THREE.MeshLambertMaterial &&
  !material.map &&
  !material.vertexColors &&
  !material.transparent &&
  material.side === THREE.FrontSide &&
  material.emissive.getHex() === 0;

const mergeable = (object: THREE.Object3D): object is THREE.Mesh =>
  object instanceof THREE.Mesh &&
  !(object instanceof THREE.InstancedMesh) &&
  !Array.isArray(object.material) &&
  !(object.material as THREE.MeshBasicMaterial).map &&
  object.visible;

/** Madeira é marrom, pedra é cinza: dá pra saber o acabamento pela cor. */
const kindOf = ({ r, g, b }: THREE.Color) => {
  const top = Math.max(r, g, b);
  const saturation = top > 0 ? (top - Math.min(r, g, b)) / top : 0;
  if (r >= g && g > b && r < 0.62 && g / r > 0.28 && g / r < 0.72 && b / g < 0.62) return KIND.wood;
  if (saturation < 0.24 && top > 0.09 && top < 0.42) return KIND.stone;
  return KIND.plain;
};

interface Finish {
  /** Gente, bicho, brinquedo: liso, sem veio nem mancha. */
  soft?: boolean;
  /** Altura do chão ali embaixo: o pé das coisas fica mais escuro. */
  ground?: number;
}

const pa = new THREE.Vector3();
const pb = new THREE.Vector3();
const pc = new THREE.Vector3();
const face = new THREE.Vector3();
const axisU = new THREE.Vector3();
const axisV = new THREE.Vector3();
const longAxis = new THREE.Vector3();
const middle = new THREE.Vector3();
let grainSeed = 0;

/** Copia a geometria já na posição final, pintando os vértices se o material for liso. */
const prepare = (object: THREE.Mesh, matrix: THREE.Matrix4, finish: Finish = {}) => {
  const source = object.geometry as THREE.BufferGeometry;
  const ready = object.material as THREE.Material;
  // já passou por aqui antes (cópia "de longe" de um boneco pronto): só reposiciona
  if ([PAINTED, PAINTED_PEEK, UNLIT, PARTY].includes(ready as THREE.MeshBasicMaterial & THREE.MeshLambertMaterial))
    return {
      geometry: new THREE.BufferGeometry().copy(source).applyMatrix4(matrix),
      material: ready === PAINTED_PEEK ? PAINTED : ready,
    };
  const geometry = source.index ? copyOf(source).toNonIndexed() : copyOf(source);
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  geometry.clearGroups();
  geometry.applyMatrix4(matrix);
  const material = object.material as THREE.Material;
  const party = material.userData.party as THREE.Color | undefined;
  const lamp = party ?? (material.userData.glow as THREE.Color | undefined);
  const count = geometry.attributes.position.count;
  if (lamp) {
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) lamp.toArray(colors, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return { geometry, material: (party ? PARTY : UNLIT) as THREE.Material };
  }
  if (!isPlain(material)) return { geometry, material };

  const { color } = material as THREE.MeshLambertMaterial;
  const kind = finish.soft ? KIND.soft : kindOf(color);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const normal = geometry.attributes.normal as THREE.BufferAttribute;
  const colors = new Uint16Array(count * 4);
  const grain = new Float32Array(count * 2);
  const packed = new Int8Array(count * 4);
  // sentido da tábua: o lado mais comprido da peça
  if (!source.boundingBox) source.computeBoundingBox();
  const size = source.boundingBox!.getSize(pa);
  const e = matrix.elements;
  const lengths = [
    size.x * Math.hypot(e[0], e[1], e[2]),
    size.y * Math.hypot(e[4], e[5], e[6]),
    size.z * Math.hypot(e[8], e[9], e[10]),
  ];
  const longest = lengths.indexOf(Math.max(...lengths)) * 4;
  longAxis.set(e[longest], e[longest + 1], e[longest + 2]).normalize();
  middle.set(e[12], e[13], e[14]);
  grainSeed = (grainSeed + 0.381966) % 1;
  const jitter = grainSeed * 40;
  const roof = object.userData.roof === true;
  for (let i = 0; i < count; i += 3) {
    pa.fromBufferAttribute(position, i).sub(middle);
    pb.fromBufferAttribute(position, i + 1).sub(middle);
    pc.fromBufferAttribute(position, i + 2).sub(middle);
    face.crossVectors(axisU.subVectors(pb, pa), axisV.subVectors(pc, pa)).normalize();
    let shape: number = kind;
    if (kind === KIND.wood && Math.abs(face.dot(longAxis)) < 0.8) {
      axisU.copy(longAxis);
      axisV.crossVectors(face, axisU).normalize();
    } else {
      if (Math.abs(face.y) > 0.99) axisU.set(1, 0, 0);
      else axisU.set(face.z, 0, -face.x).normalize();
      axisV.crossVectors(face, axisU);
    }
    if (roof && face.y > 0.2 && face.y < 0.985) {
      shape = KIND.roof;
      axisU.set(face.z, 0, -face.x).normalize();
      axisV.crossVectors(axisU, face);
    }
    for (let k = 0; k < 3; k++) {
      const p = k === 0 ? pa : k === 1 ? pb : pc;
      const n = i + k;
      grain[n * 2] = p.dot(axisU) + jitter;
      grain[n * 2 + 1] = p.dot(axisV) + (shape === KIND.roof ? 0 : jitter * 0.7);
      let shade = 1;
      if (finish.ground !== undefined && normal.getY(n) < 0.7) {
        const up = Math.max(0, Math.min(1, (p.y + middle.y - finish.ground + 0.05) / 1.1));
        shade = 0.58 + 0.42 * up * (2 - up);
        // face virada pra baixo pega menos céu
        if (normal.getY(n) < -0.5) shade *= 0.72;
      }
      colors[n * 4] = Math.min(1, color.r * shade) * 65535;
      colors[n * 4 + 1] = Math.min(1, color.g * shade) * 65535;
      colors[n * 4 + 2] = Math.min(1, color.b * shade) * 65535;
      colors[n * 4 + 3] = shape * 65535;
      packed[n * 4] = normal.getX(n) * 127;
      packed[n * 4 + 1] = normal.getY(n) * 127;
      packed[n * 4 + 2] = normal.getZ(n) * 127;
    }
  }
  geometry.setAttribute('normal', new THREE.BufferAttribute(packed, 4, true));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4, true));
  geometry.setAttribute('grain', new THREE.BufferAttribute(grain, 2));
  return { geometry, material: PAINTED as THREE.Material };
};

const flush = (
  buckets: Map<THREE.Material, THREE.BufferGeometry[]>,
  parent: THREE.Object3D,
  onMesh?: (m: THREE.Mesh) => void,
) => {
  buckets.forEach((list, material) => {
    const geometry = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (!geometry) return;
    const m = new THREE.Mesh(geometry, onMesh || material !== PAINTED ? material : PAINTED_PEEK);
    parent.add(m);
    onMesh?.(m);
  });
};

/** Lado de cada pedaço da malha estática. Só o que aparece na tela é desenhado. */
const CHUNK = 36;

/**
 * Junta tudo que é estático em poucas malhas, uma por quarteirão do mapa: o
 * que está atrás da câmera ou longe demais nem chega na placa de vídeo.
 */
export const mergeStatics = async (kit: Kit, breathe: () => Promise<void>) => {
  const root = kit.statics;
  root.updateMatrixWorld(true);
  const cells = new Map<string, Map<THREE.Material, THREE.BufferGeometry[]>>();
  const merged: THREE.Mesh[] = [];
  const list: THREE.Mesh[] = [];
  const visit = (object: THREE.Object3D) => {
    if (object.userData.live) return;
    if (mergeable(object)) list.push(object);
    object.children.forEach(visit);
  };
  visit(root);
  const box3 = new THREE.Box3();
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  for (const object of list) {
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    box3.copy(object.geometry.boundingBox!).applyMatrix4(object.matrixWorld);
    box3.getCenter(center);
    box3.getSize(size);
    const ground = terrainHeight(center.x, center.z);
    const wide = Math.max(size.x, size.z) > 60;
    const { geometry, material } = prepare(object, object.matrixWorld, wide ? {} : { ground });
    // o que é fosco vai por quarteirão; vidro, brilho e luz são poucos e ficam juntos
    const key =
      material === PAINTED ? `${Math.floor(center.x / CHUNK)}:${Math.floor(center.z / CHUNK)}` : 'resto';
    const cell = cells.get(key) ?? new Map<THREE.Material, THREE.BufferGeometry[]>();
    cells.set(key, cell);
    cell.set(material, [...(cell.get(material) ?? []), geometry]);
    // piso, casa, pedra: marca onde a grama não pode furar
    if (Math.min(size.x, size.z) > 0.7 && box3.min.y < ground + 0.5 && box3.max.y > ground - 0.1) {
      const b = object.geometry.boundingBox!;
      const local = new THREE.Matrix4()
        .makeScale(b.max.x - b.min.x || 1, b.max.y - b.min.y || 1, b.max.z - b.min.z || 1)
        .setPosition((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2);
      kit.covers.push({
        inverse: local.premultiply(object.matrixWorld).invert(),
        x: center.x,
        z: center.z,
        r: Math.hypot(size.x, size.z) / 2,
      });
    }
    merged.push(object);
    await breathe();
  }
  merged.forEach((object) => {
    object.removeFromParent();
    if (!SHARED.has(object.geometry)) object.geometry.dispose();
  });
  for (const cell of cells.values()) {
    flush(cell, kit.scene, (m) => {
      m.matrixAutoUpdate = false;
      m.geometry.computeBoundingBox();
      if (m.material === PAINTED) kit.chunks.push(m);
    });
    await breathe();
  }
};

const probe = new THREE.Box3();
/** Quarteirões em volta da câmera usam o material que abre o buraco; os outros, o mais leve. */
export const peekChunks = (kit: Kit, camera: THREE.Vector3, reach: number) => {
  for (const chunk of kit.chunks) {
    const near = probe.copy(chunk.geometry.boundingBox!).expandByScalar(reach).containsPoint(camera);
    chunk.material = near ? PAINTED_PEEK : PAINTED;
  }
};

/**
 * Junta os pedaços de cada grupo que se mexe (bicho, bugue, boneco): cada
 * grupo vira uma malha só, mas continua podendo girar e andar.
 */
export const bake = (group: THREE.Object3D, finish: Finish = {}) => {
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const merged: THREE.Mesh[] = [];
  group.children.forEach((child) => {
    if (mergeable(child) && !child.userData.keep) {
      child.updateMatrix();
      const { geometry, material } = prepare(child, child.matrix, finish);
      const list = buckets.get(material) ?? [];
      list.push(geometry);
      buckets.set(material, list);
      merged.push(child);
    }
  });
  group.children
    .filter((child) => !mergeable(child) || child.userData.keep)
    .forEach((child) => bake(child, finish));
  if (merged.length < 2) {
    buckets.forEach((list) => list.forEach((g) => g.dispose()));
    return;
  }
  merged.forEach((object) => {
    object.removeFromParent();
    if (!SHARED.has(object.geometry)) object.geometry.dispose();
  });
  flush(buckets, group);
};

/** Uma cópia do grupo inteiro numa malha só (versão "de longe", sem animação). */
export const flatten = (group: THREE.Object3D, finish: Finish = {}) => {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const matrix = new THREE.Matrix4();
  group.traverseVisible((child) => {
    if (!mergeable(child)) return;
    const { geometry, material } = prepare(child, matrix.multiplyMatrices(inverse, child.matrixWorld), finish);
    const list = buckets.get(material) ?? [];
    list.push(geometry);
    buckets.set(material, list);
  });
  const result = new THREE.Group();
  flush(buckets, result);
  return result;
};

/** Peça que o `bake` deve deixar separada (porque troca de material, some…). */
export const keep = <T extends THREE.Object3D>(object: T) => {
  object.userData.keep = true;
  return object;
};

/* -------------------------------------------------------------- partículas */

interface Particle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  color: THREE.Color;
  life: number;
  maxLife: number;
  gravity: number;
  grow: number;
  size: number;
}

const MAX_PARTICLES = 420;

/** Bolinhas macias de fumaça, poeira, respingo e confete: tudo numa malha só, sempre de frente. */
export class Particles {
  private active: Particle[] = [];
  private pool: Particle[] = [];
  private mesh: THREE.InstancedMesh;
  private matrix = new THREE.Matrix4();
  private scale = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    this.mesh = new THREE.InstancedMesh(
      shared(new THREE.PlaneGeometry(1.7, 1.7)),
      new THREE.MeshBasicMaterial({
        map: softDotTexture(),
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
      MAX_PARTICLES,
    );
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    scene.add(this.mesh);
  }

  spawn(
    position: THREE.Vector3 | [number, number, number],
    options: {
      color: string;
      velocity?: [number, number, number];
      size?: number;
      life?: number;
      gravity?: number;
      grow?: number;
      opacity?: number;
    },
  ) {
    if (this.active.length >= MAX_PARTICLES) return;
    const particle = this.pool.pop() ?? {
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      color: new THREE.Color(),
      life: 0,
      maxLife: 1,
      gravity: 0,
      grow: 0,
      size: 0.2,
    };
    if (Array.isArray(position)) particle.position.set(...position);
    else particle.position.copy(position);
    particle.velocity.set(...(options.velocity ?? [0, 1, 0]));
    particle.color.set(options.color);
    particle.life = particle.maxLife = options.life ?? 1;
    particle.gravity = options.gravity ?? 0;
    particle.grow = options.grow ?? 0;
    particle.size = options.size ?? 0.2;
    this.active.push(particle);
  }

  burst(position: [number, number, number], colors: string[], count = 24, speed = 4) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const up = 2 + Math.random() * speed;
      this.spawn(position, {
        color: colors[i % colors.length],
        velocity: [Math.cos(angle) * speed * Math.random(), up, Math.sin(angle) * speed * Math.random()],
        size: 0.12 + Math.random() * 0.12,
        life: 0.9 + Math.random() * 0.6,
        gravity: 9,
      });
    }
  }

  update(dt: number, facing: THREE.Quaternion) {
    let n = 0;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const particle = this.active[i];
      particle.life -= dt;
      if (particle.life <= 0) {
        this.active.splice(i, 1);
        this.pool.push(particle);
        continue;
      }
      particle.velocity.y -= particle.gravity * dt;
      particle.position.addScaledVector(particle.velocity, dt);
      const k = particle.life / particle.maxLife;
      const size = Math.max(0.01, particle.size * (k + particle.grow * (1 - k)));
      this.matrix.compose(particle.position, facing, this.scale.setScalar(size));
      this.mesh.setMatrixAt(n, this.matrix);
      this.mesh.setColorAt(n, particle.color);
      n++;
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    if (!n) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/* --------------------------------------------------------------- colisão */

/** Empurra um círculo pra fora de obstáculos e paredes. Devolve se bateu. */
export const collide = (kit: Kit, position: { x: number; z: number }, radius: number) => {
  let hit = false;
  for (const obstacle of kit.obstacles) {
    const dx = position.x - obstacle.x;
    const dz = position.z - obstacle.z;
    const min = obstacle.r + radius;
    if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
    const distance = Math.hypot(dx, dz);
    if (distance < min && distance > 0.0001) {
      position.x = obstacle.x + (dx / distance) * min;
      position.z = obstacle.z + (dz / distance) * min;
      hit = true;
    }
  }
  for (const wall of kit.walls) {
    const wx = wall.bx - wall.ax;
    const wz = wall.bz - wall.az;
    const length2 = wx * wx + wz * wz || 1;
    const k = Math.max(0, Math.min(1, ((position.x - wall.ax) * wx + (position.z - wall.az) * wz) / length2));
    const cx = wall.ax + wx * k;
    const cz = wall.az + wz * k;
    const dx = position.x - cx;
    const dz = position.z - cz;
    const distance = Math.hypot(dx, dz);
    if (distance < radius) {
      if (distance > 0.0001) {
        position.x = cx + (dx / distance) * radius;
        position.z = cz + (dz / distance) * radius;
      } else {
        // em cima da linha: empurra pela normal da parede
        const n = Math.sqrt(length2);
        position.x = cx - (wz / n) * radius;
        position.z = cz + (wx / n) * radius;
      }
      hit = true;
    }
  }
  return hit;
};
