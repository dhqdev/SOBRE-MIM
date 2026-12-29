/** Onde cada personagem flutua na abertura, em volta da mesa. O nome é o `slug` do projeto. */
export interface Role {
  slug: string;
  /** x, y e z a partir do centro da mesa; o tampo fica em y = 0. */
  wide: [number, number, number];
  /** No celular a cena é mais alta que larga; sem posição, ele não aparece. */
  tall?: [number, number, number];
  size: number;
  /** Tamanho no celular, quando precisa ser outro. */
  tallSize?: number;
  /** Para onde ele olha, em radianos. */
  turn: number;
}

export const CAST: Role[] = [
  { slug: 'comandou', wide: [-3.15, 0.35, 0.9], tall: [-1.62, -1.25, 1.2], size: 0.66, turn: 0.35 },
  { slug: 'netpet', wide: [2.75, -0.95, 1.5], tall: [1.5, -1.18, 1.2], size: 0.74, turn: -0.35 },
  { slug: 'meta-bot', wide: [3.2, 1.35, 0.1], tall: [1.88, 0.95, 0.5], size: 0.66, tallSize: 0.52, turn: -0.4 },
  { slug: 'winmac', wide: [-2.5, 2.35, -0.3], tall: [-2.0, 1.2, 0.2], size: 0.56, turn: 0.35 },
  { slug: 'tekvosoft-chat', wide: [1.95, 3.2, -0.8], tall: [1.75, 3.05, -0.8], size: 0.54, turn: -0.25 },
  { slug: 'meuplanejai', wide: [-3.95, 1.95, -1.1], tall: [-1.8, 2.95, -0.8], size: 0.56, turn: 0.4 },
  { slug: 'bubu', wide: [-1.9, -1.25, 1.6], size: 0.5, turn: 0.25 },
  { slug: 'manutencao-ativos', wide: [4.0, 2.85, -1.2], size: 0.5, turn: -0.4 },
  { slug: 'flappy-bird-ia', wide: [-0.95, 3.75, -1.4], tall: [0, 4.05, -1.2], size: 0.48, turn: 0 },
  { slug: 'casa-43', wide: [4.15, -0.15, -0.8], size: 0.52, turn: -0.35 },
];
