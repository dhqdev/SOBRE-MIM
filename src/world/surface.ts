import * as THREE from 'three';

/**
 * O "acabamento" do sítio: uma textura de ruído feita na hora (não pesa no
 * download) e os pedacinhos de shader que dão veio na madeira, grão na pedra,
 * telha no telhado e abrem um buraco no que tapa a visão do boneco.
 */

/** Tipo de superfície gravado em cada vértice (canal alfa da cor). */
export const KIND = { plain: 1, wood: 0.8, roof: 0.6, stone: 0.4, soft: 0.2 } as const;

/* ------------------------------------------------------------ ruído */

const NOISE = 256;

/** Ruído que se repete sem emenda: `period` células por lado. */
const layer = (period: number, seed: number) => {
  const grid = new Float32Array(period * period);
  let s = seed;
  for (let i = 0; i < grid.length; i++) {
    s = (s * 16807) % 2147483647;
    grid[i] = s / 2147483647;
  }
  const out = new Float32Array(NOISE * NOISE);
  const at = new Int32Array(NOISE);
  const mix = new Float32Array(NOISE);
  for (let i = 0; i < NOISE; i++) {
    const p = (i / NOISE) * period;
    at[i] = Math.floor(p);
    const f = p - at[i];
    mix[i] = f * f * (3 - 2 * f);
  }
  for (let y = 0; y < NOISE; y++) {
    const y0 = at[y] * period;
    const y1 = ((at[y] + 1) % period) * period;
    for (let x = 0; x < NOISE; x++) {
      const x0 = at[x];
      const x1 = (x0 + 1) % period;
      const top = grid[y0 + x0] + (grid[y0 + x1] - grid[y0 + x0]) * mix[x];
      const low = grid[y1 + x0] + (grid[y1 + x1] - grid[y1 + x0]) * mix[x];
      out[y * NOISE + x] = top + (low - top) * mix[y];
    }
  }
  return out;
};

let noise: THREE.DataTexture | null = null;

/**
 * R = nuvens grandes, G = grão miúdo, B e A = inclinação (o relevo do grão,
 * usado como normal na água e no chão).
 */
export const noiseTexture = () => {
  if (noise) return noise;
  const octaves = [4, 8, 16, 32, 64, 128].map((period, i) => layer(period, 7919 * (i + 1)));
  const n = NOISE * NOISE;
  const big = new Float32Array(n);
  const fine = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    big[i] =
      octaves[0][i] * 0.42 + octaves[1][i] * 0.27 + octaves[2][i] * 0.16 + octaves[3][i] * 0.1 + octaves[4][i] * 0.05;
    fine[i] = octaves[3][i] * 0.3 + octaves[4][i] * 0.35 + octaves[5][i] * 0.35;
  }
  const data = new Uint8Array(n * 4);
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < NOISE; y++)
    for (let x = 0; x < NOISE; x++) {
      const i = y * NOISE + x;
      const right = y * NOISE + ((x + 1) % NOISE);
      const down = ((y + 1) % NOISE) * NOISE + x;
      const h = (k: number) => big[k] * 2.2 + fine[k] * 0.35;
      data[i * 4] = byte((big[i] - 0.5) * 1.7 + 0.5);
      data[i * 4 + 1] = byte((fine[i] - 0.5) * 1.6 + 0.5);
      data[i * 4 + 2] = byte(0.5 + (h(i) - h(right)) * 2.4);
      data[i * 4 + 3] = byte(0.5 + (h(i) - h(down)) * 2.4);
    }
  noise = new THREE.DataTexture(data, NOISE, NOISE, THREE.RGBAFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.magFilter = THREE.LinearFilter;
  noise.generateMipmaps = true;
  // sem anisotropia: é a textura mais lida da cena e, de longe, um ruído borrado fica até melhor
  noise.anisotropy = 1;
  noise.needsUpdate = true;
  return noise;
};

/* ------------------------------------------------- valores que todos usam */

/** Atualizados pelo motor a cada quadro e lidos por todos os shaders. */
export const shared3d = {
  uNoise: { value: null as THREE.Texture | null },
  uTime: { value: 0 },
  /** Onde está o boneco, visto da câmera (pra abrir o buraco no que tapa ele). */
  uFocus: { value: new THREE.Vector3(0, 0, -10) },
  /** Onde está o boneco no mundo (a grama se afasta dos pés). */
  uFeet: { value: new THREE.Vector3() },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunColor: { value: new THREE.Color() },
  uSkyTop: { value: new THREE.Color() },
  uSkyLow: { value: new THREE.Color() },
};

/**
 * Some (pontilhado) com o que fica entre a câmera e o boneco: copa de árvore,
 * parede, toldo. Usa `vViewPosition`, que os materiais do three já calculam.
 */
export const PEEK = /* glsl */ `
  {
    vec3 eyeRay = -vViewPosition;
    float focusLength = length(uFocus);
    vec3 focusDir = uFocus / focusLength;
    float along = dot(eyeRay, focusDir);
    float away = length(eyeRay - focusDir * along);
    float hole = (1.0 - smoothstep(1.1, 2.3, away)) * (1.0 - smoothstep(focusLength - 2.6, focusLength - 1.6, along));
    hole = max(hole, 1.0 - smoothstep(1.0, 2.4, length(eyeRay)));
    float dither = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (hole > dither + 0.001) discard;
  }
`;

/** De dia os postes estão apagados: pula a conta deles em cada pontinho da tela. */
export const skipDarkLamps = (fragmentShader: string) => {
  const measure = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  const start = chunk.indexOf(measure);
  const paint = chunk.indexOf('RE_Direct(', start);
  const end = chunk.indexOf(';', paint) + 1;
  if (start < 0 || paint < 0) return fragmentShader;
  return fragmentShader.replace(
    '#include <lights_fragment_begin>',
    `${chunk.slice(0, start)}if ( pointLight.color.r > 0.0 ) {\n${chunk.slice(start, end)}\n}${chunk.slice(end)}`,
  );
};

/**
 * Material fosco das coisas do sítio: cor no vértice e acabamento por tipo.
 * `peek` = pode abrir o buraco quando tapa o boneco.
 */
export const paintedMaterial = (peek: boolean) => {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNoise: shared3d.uNoise, uFocus: shared3d.uFocus });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 grain;\nvarying vec2 vGrain;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uNoise;\nuniform vec3 uFocus;\nvarying vec2 vGrain;',
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        ${peek ? PEEK : ''}
        {
          float kind = vColor.a;
          diffuseColor.rgb *= vColor.rgb;
          diffuseColor.a = 1.0;
          if (kind > 0.9) {
            // reboco, metal, tecido: só um leve manchado
            vec4 n = texture2D(uNoise, vGrain * 0.17);
            diffuseColor.rgb *= 0.9 + 0.2 * n.r + (n.g - 0.5) * 0.08;
          } else if (kind > 0.7) {
            // madeira: veio comprido no sentido da tábua
            float vein = texture2D(uNoise, vGrain * vec2(0.05, 0.62)).r;
            float line = texture2D(uNoise, vGrain * vec2(0.03, 1.9) + 0.37).g;
            diffuseColor.rgb *= 0.66 + 0.5 * vein + 0.34 * (line - 0.35);
          } else if (kind > 0.5) {
            // telhado: fileiras de telha
            vec2 tile = vGrain * vec2(2.4, 1.9);
            tile.x += 0.5 * floor(mod(tile.y, 2.0));
            vec2 cell = fract(tile);
            float tone = texture2D(uNoise, floor(tile) * 0.137 + 0.21).g;
            float curve = sin(cell.x * 3.14159);
            float lip = smoothstep(0.0, 0.22, cell.y);
            float soften = clamp(length(fwidth(tile)) * 1.3, 0.0, 1.0);
            float shade = (0.62 + 0.38 * curve) * (0.6 + 0.4 * lip) * (0.82 + 0.4 * tone);
            diffuseColor.rgb *= mix(shade * 1.22, 0.82, soften);
          } else if (kind > 0.3) {
            // pedra: manchas fortes e um pouco de musgo
            vec4 n = texture2D(uNoise, vGrain * 0.23);
            vec4 m = texture2D(uNoise, vGrain * 0.9 + 0.3);
            diffuseColor.rgb *= 0.55 + 0.6 * n.r + 0.35 * (m.g - 0.4);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.15, 0.05), smoothstep(0.6, 0.8, n.r) * 0.35);
          }
        }
        `,
      );
    shader.fragmentShader = skipDarkLamps(shader.fragmentShader);
  };
  material.customProgramCacheKey = () => `sitio-pintado-${peek}`;
  return material;
};
