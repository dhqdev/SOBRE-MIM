import * as THREE from 'three';

/**
 * Estúdio de luz: painéis macios em volta da cena viram o reflexo dos materiais,
 * com as mesmas posições usadas nas imagens dos projetos (scripts/3d/kit.py).
 */
const studioEnvironment = (renderer: THREE.WebGLRenderer) => {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#9d97b8');

  const panel = (x: number, y: number, z: number, size: number, color: string, power: number) => {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(size, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(-5, 7, 6, 3.4, '#fff1df', 9);
  panel(8, 2, 4, 3.4, '#cdbdff', 3);
  panel(5, 6, -6, 2.6, '#ffffff', 8);
  panel(-7, 3, -5, 2.4, '#d6c6ff', 6);
  panel(0, -8, 0, 7, '#b9a8ff', 0.5);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.03);
  pmrem.dispose();
  room.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      (object.material as THREE.Material).dispose();
    }
  });
  return target;
};

/** A cena vazia, já iluminada. A abertura e os cartões usam a mesma luz. */
export const studio = (renderer: THREE.WebGLRenderer) => {
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const environment = studioEnvironment(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.86;
  const key = new THREE.DirectionalLight('#fff0dc', 1.75);
  key.position.set(-4.5, 7.5, 6.5);
  const rim = new THREE.DirectionalLight('#c4b0ff', 1.6);
  rim.position.set(5, 4, -5);
  scene.add(key, rim, new THREE.HemisphereLight('#ffffff', '#c9b8ff', 0.5));
  return { scene, key, environment };
};

/** Mancha de sombra debaixo da mesa. */
export const softShadow = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(40,24,80,.42)');
  gradient.addColorStop(0.5, 'rgba(40,24,80,.16)');
  gradient.addColorStop(1, 'rgba(40,24,80,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};
