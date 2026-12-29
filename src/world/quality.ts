/**
 * Ajuste automático: mede os quadros por segundo e, se o aparelho não dá
 * conta, vai simplificando (resolução, grama, árvores, sombra) até ficar
 * fluido. Se sobrar folga por um bom tempo, sobe um degrau.
 */

export interface Level {
  /** Fração da resolução cheia. */
  ratio: number;
  /** Fração das moitas de grama. */
  grass: number;
  /** Até onde árvores e chão usam a versão detalhada. */
  detail: number;
  /** De quantos em quantos quadros a sombra é refeita. */
  shadowEvery: number;
}

const LEVELS: Level[] = [
  { ratio: 1, grass: 1, detail: 1, shadowEvery: 2 },
  { ratio: 0.86, grass: 0.8, detail: 0.88, shadowEvery: 2 },
  { ratio: 0.74, grass: 0.55, detail: 0.72, shadowEvery: 3 },
  { ratio: 0.62, grass: 0.32, detail: 0.55, shadowEvery: 4 },
  { ratio: 0.5, grass: 0.14, detail: 0.42, shadowEvery: 8 },
];

const KEY = 'sitio:qualidade';
/** Abaixo disso a pessoa sente que está travando. */
const SLOW = 46;
const SMOOTH = 57;
const WINDOW = 1.4;

export class Quality {
  private index: number;
  private time = 0;
  private frames = 0;
  private slow = 0;
  private calm = 0;
  private locked = false;
  /** De onde saiu a última descida: serve pra ver se ela adiantou. */
  private before: { index: number; fps: number } | null = null;
  /** Degraus que já se mostraram pesados demais. */
  private tooMuch = -1;

  constructor(private apply: (level: Level) => void) {
    let saved = 0;
    try {
      saved = Number(window.localStorage.getItem(KEY)) || 0;
    } catch {
      // aba anônima: começa do topo
    }
    this.index = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(saved)));
  }

  get level() {
    return LEVELS[this.index];
  }

  get step() {
    return this.index;
  }

  private go(index: number) {
    this.index = index;
    this.slow = this.calm = 0;
    try {
      window.localStorage.setItem(KEY, String(index));
    } catch {
      // tudo bem
    }
    this.apply(LEVELS[index]);
  }

  /** Só pra testes: prende num degrau. */
  hold(index: number) {
    this.locked = true;
    this.index = index;
    this.apply(LEVELS[index]);
  }

  /** Recomeça a medição (aba voltou, mundo pausado, carregando). */
  skip() {
    this.time = this.frames = 0;
  }

  frame(raw: number) {
    // aba escondida ou engasgo isolado não conta
    if (this.locked || raw > 0.4) {
      this.skip();
      return;
    }
    this.time += raw;
    this.frames++;
    if (this.time < WINDOW) return;
    const fps = this.frames / this.time;
    this.skip();
    if (fps < SLOW) {
      this.calm = 0;
      if (++this.slow < 2) return;
      // desceu dois degraus e nada mudou: o limite é do aparelho (ex.: economia
      // de bateria a 30 quadros), então devolve a beleza e para de mexer
      if (this.before && this.index - this.before.index >= 2 && fps < this.before.fps * 1.12) {
        this.locked = true;
        this.go(this.before.index);
        return;
      }
      if (this.index >= LEVELS.length - 1) return;
      this.before ??= { index: this.index, fps };
      this.tooMuch = Math.max(this.tooMuch, this.index);
      this.go(this.index + 1);
    } else {
      this.slow = 0;
      if (fps < SMOOTH) return;
      this.before = null;
      if (++this.calm >= 14 && this.index > 0 && this.index - 1 > this.tooMuch) this.go(this.index - 1);
    }
  }
}
