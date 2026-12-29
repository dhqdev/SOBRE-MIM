import * as THREE from 'three';
import { shared3d } from './surface';
import { glowTexture } from './textures';

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Quanto é dia (1), noite (0) e quanto o sol está no horizonte (crepúsculo). */
export const lightFor = (hour: number) => {
  const elevation = Math.sin(((hour - 6) / 12) * Math.PI);
  return {
    elevation,
    day: smoothstep(-0.12, 0.24, elevation),
    twilight: Math.exp(-(elevation * elevation) / 0.03),
  };
};

const C = (hex: string) => new THREE.Color(hex);
const PALETTE = {
  dayTop: C('#2a6fc4'),
  dayHorizon: C('#c3dcec'),
  duskTop: C('#2f2f68'),
  duskMid: C('#b3607a'),
  duskHorizon: C('#f29a5b'),
  duskGlow: C('#ffc36b'),
  nightTop: C('#050818'),
  nightHorizon: C('#1b2748'),
};
const WHITE = C('#ffffff');
const SUN_HIGH = C('#fff0d8');
const SUN_LOW = C('#ff9550');
const NOON_GLOW = C('#fff6e0');
const scratch = new THREE.Color();

/**
 * Céu do sítio: degradê que acompanha a hora de verdade, sol com halo, nuvens
 * que andam devagar, lua e estrelas de noite, e as luzes da cena junto.
 */
export class Sky {
  private dome: THREE.Mesh;
  private uniforms = {
    top: shared3d.uSkyTop,
    horizon: shared3d.uSkyLow,
    mid: { value: new THREE.Color() },
    glow: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3(0, 0.2, -1) },
    dusk: { value: 0 },
    day: { value: 1 },
    uNoise: shared3d.uNoise,
    uTime: shared3d.uTime,
  };
  private moon: THREE.Sprite;
  private stars: THREE.Points;
  private starMaterial: THREE.PointsMaterial;
  private toLight = new THREE.Vector3(0, 1, 0);
  private toMoon = new THREE.Vector3(0, 1, 0);
  readonly hemi: THREE.HemisphereLight;
  readonly sunLight: THREE.DirectionalLight;
  readonly moonLight: THREE.DirectionalLight;
  /** 1 = dia claro, 0 = noite. Lido pelas lâmpadas, janelas e vaga-lumes. */
  day = 1;
  /** Quanto é pôr (ou nascer) do sol agora: esquenta nuvens, água e luzes. */
  twilight = 0;

  constructor(private scene: THREE.Scene) {
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(900, 32, 18),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: this.uniforms,
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 top;
          uniform vec3 horizon;
          uniform vec3 mid;
          uniform vec3 glow;
          uniform vec3 sunDir;
          uniform float dusk;
          uniform float day;
          uniform sampler2D uNoise;
          uniform float uTime;
          varying vec3 vDir;
          void main() {
            vec3 dir = normalize(vDir);
            float y = dir.y;
            // três faixas: horizonte claro, meio e topo
            float low = smoothstep(-0.03, 0.2, y);
            float high = smoothstep(0.08, 0.72, y);
            vec3 col = mix(horizon, mid, low);
            col = mix(col, top, high);
            // claridade em volta do sol (bem forte no pôr do sol, perto do horizonte)
            float facing = max(dot(dir, sunDir), 0.0);
            float wide = pow(facing, 3.0) * (1.0 - smoothstep(0.0, 0.55, y));
            col += glow * (pow(facing, 12.0) * 0.5 + wide * 0.5) * dusk;
            col += glow * pow(facing, 90.0) * 0.35 * day;

            // nuvens num teto plano lá em cima: somem perto do horizonte
            float lift = smoothstep(0.03, 0.2, y);
            if (lift > 0.0) {
              vec2 p = dir.xz / (y + 0.16);
              vec2 wind = uTime * vec2(0.0016, 0.0007);
              float shape = texture2D(uNoise, p * 0.085 + wind).r * 0.66 + texture2D(uNoise, p * 0.27 + wind * 1.9 + 0.2).r * 0.27
                + texture2D(uNoise, p * 0.9 + wind * 2.6).g * 0.11;
              float cover = smoothstep(0.5, 0.72, shape);
              // o lado do sol é claro, a barriga é cinza
              vec2 toSun = normalize(sunDir.xz + 0.0001) * 0.05;
              float ahead = texture2D(uNoise, (p + toSun * 5.0) * 0.085 + wind).r;
              float lit = clamp(0.62 + (shape - ahead) * 1.5 - cover * 0.16, 0.0, 1.0);
              vec3 bright = mix(vec3(0.055, 0.07, 0.13), vec3(1.0, 0.99, 0.97), day);
              vec3 shade = mix(vec3(0.02, 0.028, 0.06), vec3(0.56, 0.63, 0.74), day);
              bright = mix(bright, glow * 1.05, dusk * 0.8);
              shade = mix(shade, mid * 0.75, dusk * 0.8);
              col = mix(col, mix(shade, bright, lit), cover * lift * 0.9);
              col += glow * pow(facing, 8.0) * cover * lift * 0.18;
              // disco do sol, atrás das nuvens
              float disc = smoothstep(0.9993, 0.9997, facing);
              col = mix(col, mix(vec3(1.0, 0.98, 0.9), glow * 1.25, dusk), disc * (1.0 - cover) * step(-0.02, sunDir.y));
            } else {
              float disc = smoothstep(0.9988, 0.9994, facing);
              col = mix(col, glow * 1.25, disc * step(-0.06, sunDir.y));
            }
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    );
    // por último entre os opacos: só pinta onde não tem nada na frente
    this.dome.renderOrder = 0.5;
    this.dome.frustumCulled = false;
    scene.add(this.dome);

    this.moon = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture('#eef2ff', 'rgba(160,180,255,0)'),
        fog: false,
        depthWrite: false,
      }),
    );
    this.moon.scale.setScalar(70);
    scene.add(this.moon);

    const positions: number[] = [];
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * Math.PI * 2;
      const y = 0.06 + Math.random() * 0.94;
      const r = Math.sqrt(1 - y * y);
      positions.push(Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.starMaterial = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      fog: false,
      depthWrite: false,
    });
    this.stars = new THREE.Points(starGeometry, this.starMaterial);
    this.stars.frustumCulled = false;
    scene.add(this.stars);

    this.hemi = new THREE.HemisphereLight('#cfe2f5', '#5a5f3c', 1.8);
    this.sunLight = new THREE.DirectionalLight('#fff1dc', 2.6);
    this.moonLight = new THREE.DirectionalLight('#9fb4ff', 0.5);
    scene.add(this.hemi, this.sunLight, this.sunLight.target, this.moonLight, this.moonLight.target);
  }

  /** Atualiza tudo pra hora `hour` (0–24), centrado onde a câmera está. */
  update(hour: number, center: THREE.Vector3, t: number) {
    const { elevation, day, twilight } = lightFor(hour);
    this.day = day;

    // o pôr do sol pesa mais quando ainda tem um pouco de dia (antes de escurecer)
    const dusk = twilight * (0.35 + 0.65 * smoothstep(-0.15, 0.1, elevation));
    this.twilight = dusk;
    const top = this.uniforms.top.value;
    const horizon = this.uniforms.horizon.value;
    const mid = this.uniforms.mid.value;
    top
      .copy(PALETTE.nightTop)
      .lerp(PALETTE.dayTop, day)
      .lerp(PALETTE.duskTop, dusk * 0.7);
    horizon
      .copy(PALETTE.nightHorizon)
      .lerp(PALETTE.dayHorizon, day)
      .lerp(PALETTE.duskHorizon, dusk * 0.9);
    mid
      .copy(top)
      .lerp(horizon, 0.45)
      .lerp(PALETTE.duskMid, dusk * 0.7);
    this.uniforms.glow.value.copy(PALETTE.duskGlow).lerp(NOON_GLOW, 1 - dusk);
    this.uniforms.dusk.value = dusk;
    this.uniforms.day.value = day;
    const fog = this.scene.fog as THREE.Fog;
    // névoa puxa pro rosado no fim da tarde (o horizonte inteiro esquenta)
    fog.color.copy(horizon).lerp(mid, 0.3 + 0.1 * dusk);
    fog.near = 45 + day * 35;
    fog.far = 300 + day * 180;

    // O sol nasce no leste (+x), passa alto às costas de quem entra no sítio e
    // se põe no noroeste, na frente de quem chega: a luz vem sempre de onde ele está.
    const arc = ((hour - 6) / 12) * Math.PI;
    const low = 1 - smoothstep(0.08, 0.5, elevation);
    const sunDir = this.uniforms.sunDir.value;
    sunDir.set(Math.cos(arc), elevation * 1.15, 0.55 * (1 - low) - 1.15 * low).normalize();
    shared3d.uSunDir.value.copy(sunDir);
    this.toLight.copy(sunDir).setY(Math.max(0.2, sunDir.y)).normalize();
    this.toMoon.set(-Math.cos(arc) * 0.8, 0.75, -0.62).normalize();
    this.moon.position
      .copy(center)
      .add(scratchVector.set(-Math.cos(arc) * 0.55, 0.42 - Math.max(0, elevation), -0.8).normalize().multiplyScalar(820));
    this.moon.material.opacity = smoothstep(0.1, -0.2, elevation);
    this.moon.visible = this.moon.material.opacity > 0.01;
    this.dome.position.copy(center);
    this.stars.position.copy(center);
    this.stars.rotation.y = t * 0.004;
    this.starMaterial.opacity = (1 - day) * (0.75 + Math.sin(t * 1.3) * 0.15);
    this.stars.visible = day < 0.98;

    this.hemi.intensity = 0.82 + day * 1.03 + dusk * 0.35;
    this.hemi.color.set('#7d8cff').lerp(scratch.set('#cfe2f5'), day).lerp(scratch.set('#ffb592'), dusk * 0.6);
    this.hemi.groundColor.set('#1d2340').lerp(scratch.set('#62633f'), day);
    this.sunLight.intensity = 3.1 * day;
    this.sunLight.color.copy(SUN_HIGH).lerp(SUN_LOW, dusk * 0.9);
    shared3d.uSunColor.value.copy(this.sunLight.color).multiplyScalar(day);
    this.moonLight.intensity = 1.05 * (1 - day);
    this.moonLight.position.copy(center).addScaledVector(this.toMoon, 100);
    this.moonLight.target.position.copy(center);
    if (day < 0.5) this.moon.material.color.copy(WHITE);
  }

  /**
   * Centra a luz do sol (e a sombra) em `focus`, andando de quadradinho em
   * quadradinho da sombra: sem isso as bordas ficam tremendo quando se anda.
   */
  aimSun(focus: THREE.Vector3, reach: number, resolution: number) {
    const texel = (reach * 2) / resolution;
    right.crossVectors(UP, this.toLight).normalize();
    over.crossVectors(this.toLight, right);
    snapped.copy(focus);
    const a = snapped.dot(right);
    const b = snapped.dot(over);
    snapped.addScaledVector(right, Math.round(a / texel) * texel - a);
    snapped.addScaledVector(over, Math.round(b / texel) * texel - b);
    this.sunLight.target.position.copy(snapped);
    this.sunLight.position.copy(snapped).addScaledVector(this.toLight, 130);
  }
}

const UP = new THREE.Vector3(0, 1, 0);
const right = new THREE.Vector3();
const over = new THREE.Vector3();
const snapped = new THREE.Vector3();
const scratchVector = new THREE.Vector3();

/** Hora local de agora, com minutos (ex.: 14.5 = 14h30). */
export const localHour = () => {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
};
