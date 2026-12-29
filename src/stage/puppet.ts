import * as THREE from 'three';
import { Blink, Gesture, clamp, damp } from './motion';

/** O que cada gesto recebe: as partes, o tempo, a força do gesto e a atenção, de 0 a 1. */
interface Beat {
  part: (name: string) => THREE.Object3D;
  t: number;
  dt: number;
  gesture: number;
  attention: number;
}

type Habit = (beat: Beat) => void;

const { sin } = Math;

/** Balanço de planta ao vento: duas ondas lentas que não se repetem igual. */
const breeze = (t: number, size: number) => (sin(t * 0.9) + sin(t * 2.1 + 1) * 0.4) * size;

/**
 * O jeito de cada um. São movimentos pequenos, os que o próprio objeto faria:
 * o cachorro abana o rabo, a engrenagem gira devagar, o balão digita.
 */
const HABITS: Record<string, Habit> = {
  comandou: ({ part, t, gesture }) => {
    part('head').rotation.z = sin(t * 0.8) * 0.018 + gesture * 0.07;
  },
  meuplanejai: ({ part, t, gesture }) => {
    part('bell').rotation.z = sin(t * 1.2) * 0.03 + gesture * sin(t * 8) * 0.13;
    part('coin').rotation.y = sin(t * 0.6) * 0.22;
  },
  'tekvosoft-chat': ({ part, t, gesture, attention }) => {
    part('balloon').rotation.z = sin(t * 0.9) * 0.02;
    const typing = 0.35 + 0.65 * Math.max(gesture, attention);
    for (let i = 0; i < 3; i += 1) {
      const wave = Math.max(0, sin(t * 4.2 - i * 0.85));
      part(`dot_${i}`).scale.setScalar(1 + wave * 0.38 * typing);
      part(`dot_${i}`).position.y = part(`dot_${i}`).userData.y + wave * 0.045 * typing;
    }
  },
  'manutencao-ativos': ({ part, t, dt, gesture, attention }) => {
    part('wheel').rotation.z -= dt * (0.16 + attention * 0.3);
    part('wrench').rotation.z = sin(t * 0.8) * 0.02 + gesture * sin(t * 3.2) * 0.1;
  },
  'meta-bot': ({ part, t, gesture }) => {
    part('arm').rotation.z = sin(t * 1.1) * 0.03 - gesture * (1.15 + sin(t * 5.5) * 0.2);
    // Os candles sobem e descem como em um gráfico ao vivo.
    for (let i = 0; i < 3; i += 1) {
      part(`bar_${i}`).scale.y = 1 + sin(t * 0.7 + i * 1.9) * 0.13 + sin(t * 1.7 + i) * 0.05;
    }
  },
  postop: ({ part, t, gesture }) => {
    part('clap').rotation.z = sin(t * 0.9) * 0.025 - gesture * 0.3;
  },
  winmac: ({ part, t, gesture }) => {
    part('arm').rotation.z = sin(t * 1.1) * 0.03 + gesture * sin(t * 5.5) * 0.2;
  },
  netpet: ({ part, t, dt, gesture, attention }) => {
    const tail = part('tail');
    // A frase do rabo é somada aos poucos: ele acelera sem dar tranco.
    const excited = Math.max(attention, gesture * 0.7);
    tail.userData.phase = (tail.userData.phase ?? 0) + dt * (3.2 + excited * 7);
    tail.rotation.z = sin(tail.userData.phase) * (0.1 + excited * 0.22);
    part('head').rotation.z = sin(t * 0.7) * 0.02 + gesture * 0.13;
    part('ear_l').rotation.z = sin(t * 1.1) * 0.03 + gesture * 0.08;
    part('ear_r').rotation.z = sin(t * 1.1 + 0.6) * 0.03 + gesture * 0.08;
  },
  memora: ({ part, t, gesture }) => {
    part('pencil').rotation.z = sin(t * 0.9) * 0.025 + gesture * sin(t * 7) * 0.06;
    part('pencil').position.y = part('pencil').userData.y + gesture * sin(t * 3.5) * 0.03;
  },
  'casa-43': ({ part, t }) => {
    part('tree').rotation.z = breeze(t, 0.022);
  },
  bubu: ({ part, t, gesture }) => {
    part('sprout').rotation.z = breeze(t, 0.06);
    part('arm_l').rotation.z = sin(t * 1.3) * 0.04 - gesture * (0.35 + sin(t * 6) * 0.12);
    part('arm_r').rotation.z = sin(t * 1.3 + 0.8) * 0.04;
  },
  openwii: ({ part, t, gesture }) => {
    part('phone').rotation.z = sin(t * 0.8) * 0.02 + gesture * sin(t * 2.8) * 0.12;
    part('melon').rotation.z = sin(t * 0.9 + 1) * 0.02;
  },
  'flappy-bird-ia': ({ part, t, gesture }) => {
    const flutter = sin(t * 1.5) * 0.05 + gesture * sin(t * 10) * 0.22;
    part('wing_l').rotation.z = -flutter;
    part('wing_r').rotation.z = flutter;
  },
  'encontro-com-deus': ({ part, t }) => {
    part('tree_l').rotation.z = breeze(t, 0.02);
    part('tree_r').rotation.z = breeze(t + 1.4, 0.02);
  },
  'bci-on1': ({ part, t, gesture }) => {
    part('gavel').rotation.z = sin(t * 0.8) * 0.012 - gesture * (0.05 + sin(t * 4) * 0.035);
  },
};

/** Quem é casa ou igreja não olha para ninguém. */
const STILL = new Set(['casa-43', 'encontro-com-deus']);

let seeds = 0;

/** Um boneco vivo: respira, pisca, olha para o cursor e tem um gesto só dele. */
export class Puppet {
  /** Posição e tamanho ficam por conta de quem usa. */
  readonly root = new THREE.Group();
  readonly look = new THREE.Vector2();
  attention = 0;

  private body = new THREE.Group();
  private parts = new Map<string, THREE.Object3D>();
  private blink = new Blink();
  private gesture: Gesture;
  private t: number;
  private wasAttentive = false;

  constructor(
    readonly slug: string,
    model: THREE.Object3D,
  ) {
    const mesh = model.getObjectByName(slug)!.clone(true);
    mesh.position.set(0, 0, 0);
    mesh.traverse((object) => {
      const name = object.name.split('__')[1];
      if (!name || name.endsWith('_peca')) return;
      object.userData.y = object.position.y;
      this.parts.set(name, object);
    });
    this.body.add(mesh);
    this.root.add(this.body);
    seeds += 1;
    this.t = seeds * 2.37;
    this.gesture = new Gesture(2.6, [7, 14], 2.5 + ((seeds * 1.9) % 8));
  }

  private part = (name: string) => {
    let part = this.parts.get(name);
    if (!part) {
      part = new THREE.Object3D();
      part.userData.y = 0;
      this.parts.set(name, part);
    }
    return part;
  };

  /** `x` e `y`, de -1 a 1, dizem para onde olhar. */
  update(dt: number, x: number, y: number, attentive: boolean) {
    this.t += dt;
    const { t, look, body } = this;
    this.attention = damp(this.attention, attentive ? 1 : 0, 3.5, dt);
    if (attentive && !this.wasAttentive) this.gesture.start();
    this.wasAttentive = attentive;

    // Respiração: quase nada, mas é o que tira a cara de estátua.
    const breath = sin(t * 1.55);
    body.scale.set(1 - breath * 0.004, 1 + breath * 0.009, 1 - breath * 0.004);

    if (!STILL.has(this.slug)) {
      const pull = 0.55 + this.attention * 0.45;
      look.x = damp(look.x, clamp(x, -1, 1) * pull, 3.2, dt);
      look.y = damp(look.y, clamp(y, -1, 1) * pull, 3.2, dt);
      const head = this.parts.get('head');
      if (head) {
        head.rotation.y = look.x * 0.4;
        head.rotation.x = -look.y * 0.18;
      }
      body.rotation.y = look.x * (head ? 0.14 : 0.36);
      body.rotation.x = -look.y * (head ? 0.04 : 0.13);
    }
    body.rotation.z = sin(t * 0.62) * 0.012;

    const open = 0.07 + this.blink.step(dt) * 0.93;
    this.part('eye_l').scale.y = open;
    this.part('eye_r').scale.y = open;

    HABITS[this.slug]?.({ part: this.part, t, dt, gesture: this.gesture.step(dt), attention: this.attention });
  }
}
