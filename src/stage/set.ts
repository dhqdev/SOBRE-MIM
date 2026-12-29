import * as THREE from 'three';

/** Altura do piso; o tampo da mesa fica em y = 0. */
export const FLOOR = -1.6;

/** O palco redondo, de borda macia. */
const platform = (dark: boolean) => {
  const radius = 2.85;
  const bevel = 0.07;
  const outline = [new THREE.Vector2(0, 0)];
  for (let i = 0; i <= 6; i += 1) {
    const angle = (i / 6) * (Math.PI / 2);
    outline.push(new THREE.Vector2(radius - bevel + Math.sin(angle) * bevel, Math.cos(angle) * bevel - bevel));
  }
  outline.push(new THREE.Vector2(radius, -0.15), new THREE.Vector2(radius - 0.06, -0.2));
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(outline, 96),
    new THREE.MeshStandardMaterial({ color: dark ? '#251c49' : '#e6dcff', roughness: 0.62, side: THREE.DoubleSide }),
  );
  mesh.position.y = FLOOR;
  mesh.receiveShadow = true;
  return mesh;
};

const HALO = {
  dark: ['139, 92, 246', 0.95],
  light: ['167, 139, 250', 0.62],
} as const;

/** O círculo de luz atrás do David: cheio em cima, some perto da mesa. */
const halo = (dark: boolean) => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const [color, strength] = HALO[dark ? 'dark' : 'light'];
  const gradient = context.createLinearGradient(0, 0, 0, size);
  gradient.addColorStop(0, `rgba(${color}, ${strength})`);
  gradient.addColorStop(0.45, `rgba(${color}, ${strength * 0.5})`);
  gradient.addColorStop(0.86, `rgba(${color}, 0)`);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
  context.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
  );
};

/** O cenário da abertura. As cores mudam com o tema do aparelho. */
export const buildSet = (dark: boolean) => {
  const root = new THREE.Group();
  const floor = platform(dark);
  const light = halo(dark);
  light.position.set(0, 1.95, -1.7);
  light.scale.setScalar(4.5);
  root.add(floor, light);
  return { root, floor, light };
};
