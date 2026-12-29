import * as THREE from 'three';

export const { clamp, damp, lerp } = THREE.MathUtils;

/** Vai de 0 a 1 sem arrancar nem parar de repente. */
export const ease = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Piscada: devolve quanto o olho está aberto, de 0 a 1, em intervalos irregulares. */
export class Blink {
  private left = 1 + Math.random() * 3;
  private time = 1;

  step(dt: number) {
    this.left -= dt;
    this.time += dt;
    if (this.left < 0) {
      // De vez em quando pisca duas vezes seguidas, como gente.
      this.left = Math.random() < 0.18 ? 0.32 : 2.4 + Math.random() * 3.6;
      this.time = 0;
    }
    const t = this.time;
    // Fecha rápido e abre mais devagar.
    if (t < 0.07) return 1 - ease(t / 0.07);
    if (t < 0.24) return ease((t - 0.07) / 0.17);
    return 1;
  }
}

/** Um gesto que começa, dura e termina com calma. `value` vai de 0 a 1 e volta. */
export class Gesture {
  value = 0;
  private time = Infinity;
  private next: number;

  constructor(
    private length: number,
    private every: [number, number],
    first = every[0],
  ) {
    this.next = first;
  }

  start() {
    if (this.time < this.length) return;
    this.time = 0;
  }

  step(dt: number) {
    this.next -= dt;
    if (this.next < 0) {
      this.next = this.every[0] + Math.random() * (this.every[1] - this.every[0]) + this.length;
      this.start();
    }
    this.time += dt;
    const enter = ease(this.time / 0.65);
    const leave = ease((this.length - this.time) / 0.75);
    this.value = this.time < this.length ? Math.min(enter, leave) : 0;
    return this.value;
  }
}
