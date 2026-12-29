/** Os personagens da abertura. O nome é o `slug` do projeto. */
export interface Role {
  slug: string;
  /**
   * Lugar no arco em volta do David, em graus: 0 é a direita, 90 é em cima e 180 é a
   * esquerda. Quem não tem ângulo fica de pé no palco, em [x, z].
   */
  wide: number | [number, number];
  /** No celular a cena é mais alta que larga; sem lugar, ele não aparece. */
  tall?: number | [number, number];
  size: number;
}

export const CAST: Role[] = [
  { slug: 'comandou', wide: 194, tall: [-1.42, 1.5], size: 0.6 },
  { slug: 'meuplanejai', wide: 164, tall: 132, size: 0.52 },
  { slug: 'winmac', wide: 135, tall: 8, size: 0.52 },
  { slug: 'flappy-bird-ia', wide: 106, tall: 90, size: 0.47 },
  { slug: 'tekvosoft-chat', wide: 74, tall: 48, size: 0.52 },
  { slug: 'manutencao-ativos', wide: 45, size: 0.5 },
  { slug: 'meta-bot', wide: 15, tall: 172, size: 0.56 },
  { slug: 'casa-43', wide: -15, size: 0.5 },
  { slug: 'netpet', wide: [2.05, 1.5], tall: [1.4, 1.5], size: 0.62 },
  { slug: 'bubu', wide: [-2.1, 1.5], size: 0.46 },
];

/** O arco: centro e raios, na largura do computador e na do celular. */
export const ORBIT = {
  wide: { y: 1.35, rx: 3.12, ry: 2.8 },
  tall: { y: 1.5, rx: 1.92, ry: 2.55 },
};
