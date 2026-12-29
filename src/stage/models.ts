import type * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

type ModelName = 'david' | 'bonecos';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<ModelName, Promise<THREE.Group>>();

/** Baixa cada arquivo uma vez só: a abertura e os cartões usam os mesmos bonecos. */
export const loadModel = (name: ModelName) => {
  let model = cache.get(name);
  if (!model) {
    model = loader.loadAsync(`/media/3d/${name}.glb`).then((file) => file.scene);
    model.catch(() => cache.delete(name));
    cache.set(name, model);
  }
  return model;
};
