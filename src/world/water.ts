import * as THREE from 'three';
import { shared3d } from './surface';
import {
  STREAM_HALF,
  STREAM_PATH,
  WATER_Y,
  nearestStream,
  stillWater,
  terrainFrom,
  waterDistance,
} from './terrain';
import type { Kit } from './props';

/**
 * Riacho, lagos, canal e poço numa malha só (sem emenda entre eles). Cada
 * ponto sabe a profundidade e pra onde a água corre; o shader faz a onda, o
 * reflexo do céu, o brilho do sol e a espuma na margem.
 */
export const buildWater = async (kit: Kit, breathe: () => Promise<void>) => {
  const step = kit.env.mobile ? 1.5 : 1.1;
  const [x0, x1, z0, z1] = [-110, 124, -36, 88];
  const nx = Math.ceil((x1 - x0) / step);
  const nz = Math.ceil((z1 - z0) / step);
  const row = nx + 1;
  const shore = new Float32Array(row * (nz + 1));
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) shore[j * row + i] = waterDistance(x0 + i * step, z0 + j * step);
    if (j % 12 === 0) await breathe();
  }
  const ids = new Int32Array(shore.length).fill(-1);
  const position: number[] = [];
  const flow: number[] = [];
  const depth: number[] = [];
  const index: number[] = [];
  const vertex = (k: number) => {
    if (ids[k] >= 0) return ids[k];
    const x = x0 + (k % row) * step;
    const z = z0 + Math.floor(k / row) * step;
    ids[k] = depth.length;
    position.push(x, WATER_Y, z);
    depth.push(WATER_Y - terrainFrom(x, z, shore[k]));
    // a correnteza é forte no meio do riacho e some dentro dos lagos
    const { distance, segment } = nearestStream(x, z);
    const [ax, az] = STREAM_PATH[segment];
    const [bx, bz] = STREAM_PATH[segment + 1];
    const length = Math.hypot(bx - ax, bz - az) || 1;
    const inStream = Math.max(0, 1 - Math.max(0, distance - STREAM_HALF * 0.5) / (STREAM_HALF * 1.2));
    const calm = Math.max(0, Math.min(1, (stillWater(x, z) + 7) / 7));
    const speed = inStream * calm;
    flow.push(((bx - ax) / length) * speed, ((bz - az) / length) * speed);
    return ids[k];
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * row + i;
      if (Math.min(shore[k], shore[k + 1], shore[k + row], shore[k + row + 1]) > 0.8) continue;
      const [a, b, c, d] = [vertex(k), vertex(k + 1), vertex(k + row), vertex(k + row + 1)];
      index.push(a, c, b, b, c, d);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2));
  geometry.setAttribute('depth', new THREE.Float32BufferAttribute(depth, 1));
  geometry.setIndex(index);

  const uniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    uNoise: shared3d.uNoise,
    uTime: shared3d.uTime,
    uSunDir: shared3d.uSunDir,
    uSunColor: shared3d.uSunColor,
    uSkyTop: shared3d.uSkyTop,
    uSkyLow: shared3d.uSkyLow,
    uDay: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    fog: true,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      attribute vec2 flow;
      attribute float depth;
      varying vec2 vFlow;
      varying float vDepth;
      varying vec3 vWorld;
      void main() {
        vFlow = flow;
        vDepth = depth;
        vWorld = position;
        vec4 mvPosition = viewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uDay;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyLow;
      varying vec2 vFlow;
      varying float vDepth;
      varying vec3 vWorld;
      void main() {
        // a textura anda com a correnteza em duas fases que se revezam: nunca estica nem salta
        float speed = length(vFlow);
        float phase = uTime * 0.32;
        float a = fract(phase);
        float b = fract(phase + 0.5);
        float swap = abs(a * 2.0 - 1.0);
        vec2 at = vWorld.xz * 0.11;
        vec2 run = vFlow * 0.62;
        vec4 n1 = texture2D(uNoise, at - run * a);
        vec4 n2 = texture2D(uNoise, at - run * b + 0.43);
        vec4 n = mix(n1, n2, swap);
        vec2 drift = uTime * vec2(0.013, 0.009);
        vec2 slope = (n.ba - 0.5) * 1.1;
        slope += (texture2D(uNoise, vWorld.xz * 0.047 + drift).ba - 0.5) * 0.7;
        slope += (texture2D(uNoise, vWorld.zx * 0.23 - drift * 2.1).ba - 0.5) * 0.55;
        vec3 toEye = cameraPosition - vWorld;
        float far = length(toEye);
        vec3 eye = toEye / far;
        // de longe as ondinhas se misturam: acalma pra não cintilar
        vec3 normal = normalize(vec3(slope.x, mix(1.25, 3.2, smoothstep(20.0, 130.0, far)), slope.y));

        float deep = smoothstep(0.05, 1.05, vDepth);
        vec3 bottom = mix(vec3(0.23, 0.24, 0.13), vec3(0.018, 0.095, 0.105), deep);
        vec3 body = bottom * (0.1 + 0.95 * uDay) + uSkyLow * 0.035 * deep;
        float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(normal, eye), 0.0), 4.2);
        vec3 bounce = reflect(-eye, normal);
        vec3 sky = mix(uSkyLow, uSkyTop, pow(clamp(bounce.y, 0.0, 1.0), 0.55));
        // a mata em volta escurece o reflexo rente à água
        sky *= mix(0.55, 1.0, smoothstep(0.02, 0.3, bounce.y));
        vec3 col = mix(body, sky, clamp(fresnel, 0.0, 0.86));
        float glint = pow(max(dot(bounce, uSunDir), 0.0), 260.0) + 0.08 * pow(max(dot(bounce, uSunDir), 0.0), 24.0);
        col += uSunColor * glint * 1.6;

        // espuma: linha fina na margem e riscos onde a correnteza é forte
        float rim = 1.0 - smoothstep(0.02, 0.3, vDepth + (n.r - 0.5) * 0.3 + sin(uTime * 0.9 + n.g * 5.0) * 0.03);
        float streak = smoothstep(0.62, 0.8, n.g * 0.55 + n.r * 0.5) * smoothstep(0.35, 0.95, speed) * 0.42;
        float foam = clamp(rim * 0.55 + streak, 0.0, 1.0);
        col = mix(col, (vec3(0.05, 0.06, 0.1) + 0.8 * uDay) * mix(vec3(1.0), uSkyLow, 0.35), foam);
        float alpha = mix(0.4, 0.94, deep);
        alpha = max(alpha, max(foam * 0.85, fresnel));
        alpha *= smoothstep(-0.03, 0.09, vDepth);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  const water = new THREE.Mesh(geometry, material);
  water.renderOrder = 1;
  water.matrixAutoUpdate = false;
  kit.scene.add(water);
  kit.night.hooks.push((night) => (uniforms.uDay.value = 1 - night));
};
