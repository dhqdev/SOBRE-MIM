import * as THREE from 'three';
import { Field } from './field';
import { shared3d, skipDarkLamps } from './surface';
import type { Kit } from './props';

/**
 * Grama de verdade em volta da câmera: uma malha só, com moitas que nunca saem
 * do lugar no mundo. Quando a pessoa anda, as que ficam pra trás reaparecem
 * lá na frente (a conta é toda na placa de vídeo).
 */

/** Uma moita: 5 folhas curvas de tamanhos diferentes. */
const clump = () => {
  const blades: [number, number, number, number, number][] = [
    // x, z, giro, altura, inclinação
    [0, 0, 0.3, 1, 0.24],
    [0.15, 0.08, 2.1, 0.78, 0.32],
    [-0.13, 0.12, 4.0, 0.88, 0.2],
    [0.06, -0.16, 5.3, 0.66, 0.38],
    [-0.1, -0.09, 1.2, 0.58, 0.3],
  ];
  const position: number[] = [];
  const index: number[] = [];
  for (const [x, z, turn, height, lean] of blades) {
    const start = position.length / 3;
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const put = (side: number, up: number, width: number) => {
      const bend = lean * up * up;
      position.push(x + c * side * width + s * bend, up * height, z - s * side * width + c * bend);
    };
    put(-1, 0, 0.034);
    put(1, 0, 0.034);
    put(-1, 0.55, 0.026);
    put(1, 0.55, 0.026);
    put(0, 1, 0);
    index.push(start, start + 1, start + 2, start + 2, start + 1, start + 3, start + 2, start + 3, start + 4);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      position.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  geometry.setIndex(index);
  return geometry;
};

export class Grass {
  private uniforms = { uCenter: { value: new THREE.Vector2() }, uSize: { value: 60 } };
  private geometry = clump();
  private forward = new THREE.Vector3();
  readonly mesh: THREE.Mesh;

  constructor(
    kit: Kit,
    field: Field,
    private max: number,
    size: number,
  ) {
    this.uniforms.uSize.value = size;
    const seeds = new Float32Array(max * 4);
    // sequência que espalha por igual: com menos moitas o gramado só fica mais ralo
    for (let i = 0; i < max; i++) {
      seeds[i * 4] = (0.5 + i * 0.7548776662466927) % 1;
      seeds[i * 4 + 1] = (0.5 + i * 0.5698402909980532) % 1;
      seeds[i * 4 + 2] = Math.random();
      seeds[i * 4 + 3] = Math.random();
    }
    this.geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
    this.geometry.instanceCount = max;
    const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, {
        uNoise: shared3d.uNoise,
        uTime: shared3d.uTime,
        uFeet: shared3d.uFeet,
        uHeights: { value: field.heightMap },
        uTints: { value: field.tintMap },
      });
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `#include <common>
          attribute vec4 seed;
          uniform sampler2D uNoise;
          uniform sampler2D uHeights;
          uniform sampler2D uTints;
          uniform vec2 uCenter;
          uniform float uSize;
          uniform float uTime;
          uniform vec3 uFeet;
          varying vec3 vBlade;`,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          vec2 spot = seed.xy * uSize;
          spot += uSize * floor((uCenter - spot) / uSize + 0.5);
          vec2 cell = (spot - vec2(${Field.origin.x.toFixed(1)}, ${Field.origin.y.toFixed(1)}) + 0.5) / vec2(${Field.size.x.toFixed(1)}, ${Field.size.y.toFixed(1)});
          vec4 tint = texture2D(uTints, cell);
          float wide = texture2D(uNoise, spot * 0.021).r;
          float grow = smoothstep(0.25, 0.75, tint.a - seed.z * 0.35 + 0.2);
          grow *= 1.0 - smoothstep(0.7, 1.0, length(spot - uCenter) / (uSize * 0.5));
          if (cell.x < 0.0 || cell.y < 0.0 || cell.x > 1.0 || cell.y > 1.0) grow = 0.0;
          float tall = (0.2 + 0.26 * seed.w + 0.24 * smoothstep(0.42, 0.75, wide)) * grow;
          float turn = seed.z * 6.2832;
          mat2 spin = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
          vec3 transformed = vec3(0.0);
          transformed.xz = spin * position.xz * (0.75 + 0.6 * tall) * (0.8 + 0.5 * seed.w);
          transformed.y = position.y * tall;
          // vento em ondas pelo pasto, e a grama abre onde a pessoa pisa
          float gust = texture2D(uNoise, spot * 0.012 + uTime * vec2(0.021, 0.013)).r;
          float sway = (gust - 0.35) * 0.75 + sin(uTime * 2.3 + seed.z * 20.0 + spot.x) * 0.07;
          float up2 = position.y * position.y;
          transformed.xz += vec2(0.8, 0.45) * sway * up2 * tall;
          vec2 off = spot - uFeet.xz;
          float push = (1.0 - smoothstep(0.25, 0.95, length(off))) * step(abs(uFeet.y - texture2D(uHeights, cell).r), 0.6);
          transformed.xz += normalize(off + 0.001) * push * 0.4 * position.y;
          transformed.y *= 1.0 - push * 0.6;
          transformed += vec3(spot.x, texture2D(uHeights, cell).r - 0.02, spot.y);
          vec3 base = tint.rgb * tint.rgb * (0.72 + 0.56 * wide);
          vBlade = base * mix(0.62, 1.55 + 0.35 * (seed.w - 0.5), position.y);
          vBlade = mix(vBlade, vBlade * vec3(1.35, 1.12, 0.62), step(0.8, seed.z) * position.y * 0.8);
          if (grow < 0.04) transformed = vec3(0.0, -900.0, 0.0);
          `,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vBlade;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vBlade;')
        // a luz da folha é a do chão embaixo dela: nada de folha preta contra o sol
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);\nvec3 nonPerturbedNormal = normal;');
      shader.fragmentShader = skipDarkLamps(shader.fragmentShader);
    };
    material.customProgramCacheKey = () => 'sitio-grama';
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.matrixAutoUpdate = false;
    kit.scene.add(this.mesh);
  }

  /** `amount` de 0 a 1: quantas moitas desenhar. */
  setAmount(amount: number) {
    this.geometry.instanceCount = Math.round(this.max * amount);
    this.mesh.visible = amount > 0;
  }

  update(camera: THREE.Camera) {
    // o gramado fica um pouco à frente da câmera, onde a pessoa está olhando
    camera.getWorldDirection(this.forward).setY(0).normalize();
    const ahead = this.uniforms.uSize.value * 0.34;
    this.uniforms.uCenter.value.set(
      camera.position.x + this.forward.x * ahead,
      camera.position.z + this.forward.z * ahead,
    );
  }
}
