import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shared3d, skipDarkLamps } from './surface';
import {
  WATER_Y,
  WORLD_RADIUS,
  airportDistance,
  terrainFrom,
  shoreDistance,
} from './terrain';
import type { Cover, Kit } from './props';

/**
 * O chão do sítio em ladrilhos. Cada ladrilho tem três versões (1, 2 e 4
 * metros entre pontos) e usa a mais simples conforme fica longe. O mesmo
 * cálculo enche duas texturas pequenas (altura e cor) que a grama lê na placa
 * de vídeo pra nascer colada no chão e da cor certa.
 */

export interface Road {
  points: [number, number][];
  width: number;
}

/** Mancha pintada no chão: retângulo (`w`/`d`) ou círculo (`r`). */
export interface Patch {
  x: number;
  z: number;
  w?: number;
  d?: number;
  r?: number;
  color: string;
  /** É gramado (muda a cor da grama) e não terra batida. */
  grass?: boolean;
}

const TILE = 40;
const REGION = { x0: -200, z0: -320, nx: 10, nz: 12 };
const COLS = REGION.nx * TILE + 1;
const ROWS = REGION.nz * TILE + 1;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const C = (hex: string) => new THREE.Color(hex);
const GRASS_A = C('#7f9c45');
const GRASS_B = C('#577d33');
const GRASS_DRY = C('#a8a457');
const FOREST = C('#4b6b35');
const ROCKY = C('#7c8063');
const MUD = C('#7d6545');
const BED = C('#6a6248');
const DIRT = C('#b08a5a');
const DIRT_DARK = C('#8f6d45');

const grassColor = (x: number, z: number, h: number, target: THREE.Color) => {
  const n =
    0.5 +
    0.25 * Math.sin(x * 0.081 + z * 0.047) +
    0.18 * Math.sin(x * 0.11 - z * 0.13 + 1.7) +
    0.12 * Math.sin(x * 0.29 + z * 0.23);
  target.copy(GRASS_A).lerp(GRASS_B, Math.max(0, Math.min(1, n)));
  const dry = smoothstep(0.2, 0.95, Math.sin(x * 0.05 + 2.1) * Math.cos(z * 0.06 - 0.4));
  target.lerp(GRASS_DRY, dry * 0.45);
  target.lerp(FOREST, smoothstep(5, 16, h) * 0.65);
  target.lerp(ROCKY, smoothstep(24, 44, h) * 0.55);
  return target;
};

const segmentDistance = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax;
  const dz = bz - az;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * k, z - az - dz * k);
};

/* ---------------------------------------------------------- material */

/** Chão: grama, terra e pedra misturadas pelo ruído (a borda da estrada fica irregular, como de verdade). */
const groundMaterial = () => {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNoise = shared3d.uNoise;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 grassTone;
        attribute vec4 soilTone;
        varying vec3 vGrass;
        varying vec4 vSoil;
        varying vec3 vSpot;
        varying vec3 vUpright;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGrass = grassTone * grassTone;
        vSoil = vec4(soilTone.rgb * soilTone.rgb, soilTone.a);
        vSpot = position;
        vUpright = normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uNoise;
        varying vec3 vGrass;
        varying vec4 vSoil;
        varying vec3 vSpot;
        varying vec3 vUpright;
        float soilMix;
        float stoneMix;
        vec2 bump;`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        {
          vec4 wide = texture2D(uNoise, vSpot.xz * 0.021);
          vec4 near = texture2D(uNoise, vSpot.xz * 0.16);
          vec4 tiny = texture2D(uNoise, vSpot.zx * 0.71);
          soilMix = smoothstep(0.3, 0.62, vSoil.a + (near.r - 0.5) * 0.55 * step(0.01, vSoil.a) * step(vSoil.a, 0.985));
          vec3 grass = vGrass * (0.72 + 0.56 * wide.r) * (0.8 + 0.28 * near.g + 0.26 * tiny.g);
          grass = mix(grass, grass * vec3(1.32, 1.12, 0.66), smoothstep(0.52, 0.86, wide.g + near.r * 0.25) * 0.5);
          vec3 soil = vSoil.rgb * (0.7 + 0.34 * near.r + 0.36 * tiny.g);
          // pedrinhas soltas na terra
          soil = mix(soil, vec3(0.36, 0.32, 0.27), smoothstep(0.76, 0.84, tiny.g) * 0.45);
          vec3 col = mix(grass, soil, soilMix);
          float steep = 1.0 - normalize(vUpright).y;
          stoneMix = smoothstep(0.2, 0.36, steep + (near.r - 0.5) * 0.16) * (1.0 - soilMix * (1.0 - smoothstep(0.22, 0.36, steep)));
          // a pedra usa o lado do barranco que está de frente, sem riscos esticados
          vec2 face = abs(vUpright.x) > abs(vUpright.z) ? vSpot.zy : vSpot.xy;
          if (steep > 0.1) {
            vec3 stone = vec3(0.2, 0.185, 0.16) * (0.42 + 0.5 * texture2D(uNoise, face * vec2(0.06, 0.09)).r + 0.4 * texture2D(uNoise, face * 0.33).g + 0.3 * wide.g);
            col = mix(col, stone, stoneMix);
          }
          bump = (near.ba - 0.5) * 0.9 + (tiny.ab - 0.5) * 0.7;
          // molhado perto da água, escuro no fundo
          float wet = 1.0 - smoothstep(${(WATER_Y + 0.02).toFixed(2)}, ${(WATER_Y + 0.42).toFixed(2)}, vSpot.y + (near.r - 0.5) * 0.25);
          col *= mix(vec3(1.0), vec3(0.5, 0.52, 0.5), wet);
          diffuseColor.rgb = col;
        }
        `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        {
          float strength = mix(0.55, 0.9, max(soilMix, stoneMix)) * (1.0 - smoothstep(30.0, 110.0, length(vViewPosition)));
          vec3 upright = normalize(normalize(vUpright) + vec3(bump.x, 0.0, bump.y) * strength);
          normal = normalize((viewMatrix * vec4(upright, 0.0)).xyz);
        }
        `,
      );
    shader.fragmentShader = skipDarkLamps(shader.fragmentShader);
  };
  material.customProgramCacheKey = () => 'sitio-chao';
  return material;
};

/* ---------------------------------------------------------- ladrilhos */

interface Tile {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  level: number;
}

/**
 * Índices de um ladrilho de `n` x `n` células pulando `step` pontos, com uma
 * saia em volta que esconde a fresta entre versões diferentes.
 */
const tileIndex = (n: number, step: number) => {
  const row = n + 1;
  const index: number[] = [];
  for (let j = 0; j < n; j += step)
    for (let i = 0; i < n; i += step) {
      const a = j * row + i;
      const b = a + step;
      const c = a + step * row;
      const d = c + step;
      // alterna a diagonal: as ladeiras não ficam riscadas num sentido só
      if (((i + j) / step) % 2) index.push(a, c, b, b, c, d);
      else index.push(a, c, d, a, d, b);
    }
  const skirt = row * row;
  const edge = (from: (k: number) => number, base: number, flip: boolean) => {
    for (let k = 0; k < n; k += step) {
      const a = from(k);
      const b = from(k + step);
      const c = skirt + base + k;
      const d = skirt + base + k + step;
      if (flip) index.push(a, b, c, b, d, c);
      else index.push(a, c, b, b, c, d);
    }
  };
  edge((k) => k, 0, true);
  edge((k) => n * row + k, row, false);
  edge((k) => k * row, row * 2, false);
  edge((k) => k * row + n, row * 3, true);
  return new THREE.BufferAttribute(new Uint16Array(index), 1);
};

/** Quatro ladrilhos vizinhos: longe da câmera viram um desenho só, bem simples. */
interface Block {
  mesh: THREE.Mesh;
  tiles: Tile[];
}

/** Um ladrilho reduzido a um ponto a cada 4 metros (com saia). */
const reduce = (source: THREE.BufferGeometry, index: THREE.BufferAttribute) => {
  const row = TILE + 1;
  const pick: number[] = [];
  for (let j = 0; j < row; j += 4) for (let i = 0; i < row; i += 4) pick.push(j * row + i);
  for (let edge = 0; edge < 4; edge++) for (let k = 0; k < row; k += 4) pick.push(row * row + edge * row + k);
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes) as [string, THREE.BufferAttribute][]) {
    const size = attribute.itemSize;
    const Kind = attribute.array.constructor as new (n: number) => Float32Array;
    const array = new Kind(pick.length * size);
    pick.forEach((from, to) => array.set(attribute.array.subarray(from * size, from * size + size) as Float32Array, to * size));
    geometry.setAttribute(name, new THREE.BufferAttribute(array, size, attribute.normalized));
  }
  return geometry.setIndex(index);
};

export class Field {
  /** Altura (metros) de cada ponto da região. */
  readonly heightMap: THREE.DataTexture;
  /** Cor da grama (raiz quadrada) e, no alfa, quanta grama nasce ali. */
  readonly tintMap: THREE.DataTexture;
  static readonly origin = new THREE.Vector2(REGION.x0, REGION.z0);
  static readonly size = new THREE.Vector2(COLS, ROWS);
  private heights = new Uint16Array(COLS * ROWS);
  private tints = new Uint8Array(COLS * ROWS * 4);
  private tiles: Tile[] = [];
  private blocks: Block[] = [];
  private material = groundMaterial();
  private levels = [tileIndex(40, 1), tileIndex(40, 2), tileIndex(40, 4)];
  private coarse = tileIndex(10, 1);
  private mountains: THREE.BufferGeometry[] = [];

  constructor(private kit: Kit) {
    this.heightMap = new THREE.DataTexture(this.heights, COLS, ROWS, THREE.RedFormat, THREE.HalfFloatType);
    this.tintMap = new THREE.DataTexture(this.tints, COLS, ROWS, THREE.RGBAFormat);
    for (const map of [this.heightMap, this.tintMap]) {
      map.minFilter = map.magFilter = THREE.LinearFilter;
      map.unpackAlignment = 1;
    }
  }

  async build(roads: Road[], patches: Patch[], breathe: () => Promise<void>) {
    const segments = roads.flatMap((road) =>
      road.points.slice(1).map((b, i) => ({ a: road.points[i], b, half: road.width / 2 })),
    );
    const spots = patches.map((patch) => ({ ...patch, tone: C(patch.color) }));
    for (let tz = 0; tz < REGION.nz; tz++)
      for (let tx = 0; tx < REGION.nx; tx++) {
        const x0 = REGION.x0 + tx * TILE;
        const z0 = REGION.z0 + tz * TILE;
        const cx = x0 + TILE / 2;
        const cz = z0 + TILE / 2;
        const reach = TILE * 0.71;
        // na serra, onde ninguém pisa, basta um ponto a cada 4 metros
        const fine = Math.hypot(cx, cz) - reach < WORLD_RADIUS + 14 || airportDistance(cx, cz) < reach + 4;
        const roadsHere = segments.filter(
          (s) => segmentDistance(cx, cz, s.a[0], s.a[1], s.b[0], s.b[1]) < reach + s.half + 2,
        );
        const spotsHere = spots.filter(
          (p) => Math.hypot(p.x - cx, p.z - cz) < reach + (p.r ?? Math.hypot(p.w ?? 0, p.d ?? 0) / 2) + 2,
        );
        this.tile(x0, z0, fine, roadsHere, spotsHere);
        await breathe();
      }
    this.horizon();
    await breathe();
    await this.group(breathe);
    this.heightMap.needsUpdate = true;
  }

  private tile(
    x0: number,
    z0: number,
    fine: boolean,
    segments: { a: [number, number]; b: [number, number]; half: number }[],
    spots: (Patch & { tone: THREE.Color })[],
  ) {
    const n = fine ? TILE : TILE / 4;
    const step = TILE / n;
    const row = n + 1;
    const total = row * row + row * 4;
    const position = new Float32Array(total * 3);
    const normal = new Int8Array(total * 4);
    const grassTone = new Uint8Array(total * 4);
    const soilTone = new Uint8Array(total * 4);
    // uma fileira a mais de cada lado: a inclinação na emenda sai igual nos dois ladrilhos
    const pad = row + 2;
    const h = new Float32Array(pad * pad);
    const w = new Float32Array(pad * pad);
    for (let j = 0; j < pad; j++)
      for (let i = 0; i < pad; i++) {
        const x = x0 + (i - 1) * step;
        const z = z0 + (j - 1) * step;
        const k = j * pad + i;
        w[k] = fine ? shoreDistance(x, z) : 40;
        h[k] = terrainFrom(x, z, w[k]);
      }
    const grass = new THREE.Color();
    const soil = new THREE.Color();
    const byte = (v: number) => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255);
    for (let j = 0; j < row; j++)
      for (let i = 0; i < row; i++) {
        const x = x0 + i * step;
        const z = z0 + j * step;
        const k = (j + 1) * pad + i + 1;
        const v = j * row + i;
        position[v * 3] = x;
        position[v * 3 + 1] = h[k];
        position[v * 3 + 2] = z;
        const nx = h[k - 1] - h[k + 1];
        const nz = h[k - pad] - h[k + pad];
        const length = Math.hypot(nx, 2 * step, nz);
        normal[v * 4] = (nx / length) * 127;
        normal[v * 4 + 1] = ((2 * step) / length) * 127;
        normal[v * 4 + 2] = (nz / length) * 127;

        grassColor(x, z, h[k], grass);
        soil.copy(DIRT);
        let bare = 0;
        let best = Infinity;
        let half = 1;
        for (const s of segments) {
          const d = segmentDistance(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) - s.half;
          if (d < best) {
            best = d;
            half = s.half;
          }
        }
        if (best < 1.4) {
          bare = 1 - smoothstep(-0.7, 1.1, best);
          // trilho das rodas no meio da estrada
          if (half > 1.4 && best < -half * 0.3 && best > -half * 0.8) soil.lerp(DIRT_DARK, 0.75);
        }
        for (const p of spots) {
          let cover = 0;
          if (p.r !== undefined) cover = 1 - smoothstep(p.r - 0.9, p.r + 0.7, Math.hypot(x - p.x, z - p.z));
          else {
            const ex = Math.abs(x - p.x) - (p.w ?? 0) / 2;
            const ez = Math.abs(z - p.z) - (p.d ?? 0) / 2;
            cover = 1 - smoothstep(-0.4, 0.9, Math.max(ex, ez));
          }
          if (cover <= 0) continue;
          if (p.grass) grass.lerp(p.tone, cover * 0.6);
          else {
            soil.lerp(p.tone, bare > 0 ? cover * 0.85 : 1);
            bare = Math.max(bare, cover);
          }
        }
        // barranco de terra molhada e o fundo do riacho
        const bank = 1 - smoothstep(0.1, 1.3, w[k]);
        if (bank > 0) {
          soil.lerp(MUD, bank).lerp(BED, 1 - smoothstep(-1.4, 0, w[k]));
          bare = Math.max(bare, bank);
        }
        grassTone[v * 4] = byte(grass.r);
        grassTone[v * 4 + 1] = byte(grass.g);
        grassTone[v * 4 + 2] = byte(grass.b);
        soilTone[v * 4] = byte(soil.r);
        soilTone[v * 4 + 1] = byte(soil.g);
        soilTone[v * 4 + 2] = byte(soil.b);
        soilTone[v * 4 + 3] = bare * 255;
        if (fine) {
          const at = (z - REGION.z0) * COLS + (x - REGION.x0);
          this.heights[at] = THREE.DataUtils.toHalfFloat(h[k]);
          this.tints.set(grassTone.subarray(v * 4, v * 4 + 3), at * 4);
          const slope = 1 - (2 * step) / length;
          this.tints[at * 4 + 3] = 255 * (1 - smoothstep(0.12, 0.55, bare)) * (1 - smoothstep(0.14, 0.26, slope));
        }
      }
    // saia: repete a borda um pouco mais pra baixo
    const drop = fine ? 1.4 : 7;
    const copy = (from: number, to: number) => {
      position[to * 3] = position[from * 3];
      position[to * 3 + 1] = position[from * 3 + 1] - drop;
      position[to * 3 + 2] = position[from * 3 + 2];
      for (const list of [normal, grassTone, soilTone]) list.copyWithin(to * 4, from * 4, from * 4 + 4);
    };
    for (let k = 0; k < row; k++) {
      copy(k, row * row + k);
      copy(n * row + k, row * row + row + k);
      copy(k * row, row * row + row * 2 + k);
      copy(k * row + n, row * row + row * 3 + k);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
    geometry.setAttribute('grassTone', new THREE.BufferAttribute(grassTone, 4, true));
    geometry.setAttribute('soilTone', new THREE.BufferAttribute(soilTone, 4, true));
    geometry.setIndex(fine ? this.levels[2] : this.coarse);
    if (fine) this.add(geometry, x0 + TILE / 2, z0 + TILE / 2);
    else this.mountains.push(geometry);
  }

  private async group(breathe: () => Promise<void>) {
    const groups = new Map<string, Tile[]>();
    for (const tile of this.tiles) {
      const key = `${Math.floor(tile.x / (TILE * 2))}:${Math.floor(tile.z / (TILE * 2))}`;
      groups.set(key, [...(groups.get(key) ?? []), tile]);
    }
    for (const tiles of groups.values()) {
      const geometry = mergeGeometries(tiles.map((tile) => reduce(tile.mesh.geometry, this.coarse)));
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.matrixAutoUpdate = false;
      this.kit.scene.add(mesh);
      this.blocks.push({ mesh, tiles });
      await breathe();
    }
  }

  private add(geometry: THREE.BufferGeometry, x: number, z: number) {
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    this.kit.scene.add(mesh);
    this.tiles.push({ mesh, x, z, level: 2 });
  }

  /** Serra até o horizonte, bem simples, em volta dos ladrilhos. */
  private horizon() {
    const size = 1800;
    const n = 100;
    const step = size / n;
    const x1 = REGION.x0 + REGION.nx * TILE;
    const z1 = REGION.z0 + REGION.nz * TILE;
    const row = n + 1;
    const position = new Float32Array(row * row * 3);
    const grassTone = new Uint8Array(row * row * 4);
    const inside = new Float32Array(row * row);
    const color = new THREE.Color();
    for (let j = 0; j < row; j++)
      for (let i = 0; i < row; i++) {
        const x = -size / 2 + i * step;
        const z = -size / 2 + j * step;
        const v = j * row + i;
        inside[v] = Math.min(x - REGION.x0, x1 - x, z - REGION.z0, z1 - z);
        const h = terrainFrom(x, z, 40);
        position[v * 3] = x;
        position[v * 3 + 1] = h - (inside[v] > 0 ? 6 : 0);
        position[v * 3 + 2] = z;
        grassColor(x, z, h, color);
        [color.r, color.g, color.b].forEach((c, k) => (grassTone[v * 4 + k] = Math.round(Math.sqrt(c) * 255)));
      }
    const index: number[] = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * row + i;
        const c = a + row;
        if (Math.min(inside[a], inside[a + 1], inside[c], inside[c + 1]) > step) continue;
        index.push(a, c, a + 1, a + 1, c, c + 1);
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('grassTone', new THREE.BufferAttribute(grassTone, 4, true));
    geometry.setAttribute('soilTone', new THREE.BufferAttribute(new Uint8Array(row * row * 4), 4, true));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    // mesmo formato dos ladrilhos, pra serra inteira virar um desenho só
    const normal = geometry.attributes.normal;
    const packed = new Int8Array(row * row * 4);
    for (let v = 0; v < normal.count; v++)
      packed.set([normal.getX(v) * 127, normal.getY(v) * 127, normal.getZ(v) * 127, 0], v * 4);
    geometry.setAttribute('normal', new THREE.BufferAttribute(packed, 4, true));
    const all = mergeGeometries([geometry, ...this.mountains]);
    this.mountains = [];
    const mesh = new THREE.Mesh(all, this.material);
    mesh.matrixAutoUpdate = false;
    this.kit.scene.add(mesh);
  }

  /** Apaga a grama debaixo de casa, piso, pedra e tronco. */
  clearGrass(covers: Cover[]) {
    const p = new THREE.Vector3();
    for (const cover of covers) {
      const x0 = Math.max(0, Math.floor(cover.x - cover.r - REGION.x0));
      const x1 = Math.min(COLS - 1, Math.ceil(cover.x + cover.r - REGION.x0));
      const z0 = Math.max(0, Math.floor(cover.z - cover.r - REGION.z0));
      const z1 = Math.min(ROWS - 1, Math.ceil(cover.z + cover.r - REGION.z0));
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) {
          p.set(i + REGION.x0, 0, j + REGION.z0).applyMatrix4(cover.inverse);
          if (Math.abs(p.x) <= 0.53 && Math.abs(p.z) <= 0.53) this.tints[(j * COLS + i) * 4 + 3] = 0;
        }
    }
    this.tintMap.needsUpdate = true;
  }

  /** Quanta grama tem nesse ponto (0 a 1), pra espalhar flor só onde é gramado. */
  grassAt(x: number, z: number) {
    const i = Math.round(x - REGION.x0);
    const j = Math.round(z - REGION.z0);
    if (i < 0 || j < 0 || i >= COLS || j >= ROWS) return 0;
    return this.tints[(j * COLS + i) * 4 + 3] / 255;
  }

  /** Troca a versão de cada ladrilho conforme a distância da câmera. */
  update(camera: THREE.Vector3, detail: number) {
    for (const { mesh, tiles } of this.blocks) {
      let nearest = 2;
      for (const tile of tiles) {
        const d = Math.hypot(tile.x - camera.x, camera.y * 0.7, tile.z - camera.z);
        const level = d < 52 * detail ? 0 : d < 115 * detail ? 1 : 2;
        nearest = Math.min(nearest, level);
        if (level === tile.level) continue;
        tile.level = level;
        tile.mesh.geometry.setIndex(this.levels[level]);
      }
      mesh.visible = nearest === 2;
      for (const tile of tiles) tile.mesh.visible = !mesh.visible;
    }
  }
}
