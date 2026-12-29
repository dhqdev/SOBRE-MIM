import * as THREE from 'three';
import { Blink, Gesture, clamp, damp, ease } from './motion';

const SIDES = ['l', 'r'] as const;

/** O David: respira, pisca, digita, olha para quem está na página e acena. */
export class Person {
  readonly root = new THREE.Group();

  private head = new THREE.Group();
  private eyes: THREE.Object3D[];
  private lids: THREE.Object3D[];
  private brows: THREE.Object3D[];
  private hands: THREE.Object3D[];
  private rest: number[];
  private browRest: number[];
  private forearm: THREE.Object3D;
  private blink = new Blink();
  private hello = new Gesture(3.2, [26, 44], 1.1);
  private raised = new THREE.Quaternion();
  private down = new THREE.Quaternion();
  private swing = new THREE.Quaternion();
  private palmDown: THREE.Quaternion;
  private palmUp: THREE.Quaternion;
  private t = 0;
  /** Alterna entre trabalhar e olhar para o visitante quando o mouse está parado. */
  private mood = 0;
  private work = 0;

  constructor(model: THREE.Object3D) {
    const part = (name: string) => model.getObjectByName(`david_${name}`)!;
    const pair = (name: string) => SIDES.map((side) => part(`${name}_${side}`));
    this.eyes = pair('eye');
    this.lids = pair('lid');
    this.brows = pair('brow');
    this.hands = pair('hand');

    // A cabeça gira pelo pescoço, e o que é do rosto vai junto.
    const skull = part('head');
    this.head.position.copy(skull.position);
    this.head.position.y -= 0.72;
    for (const piece of [skull, ...this.eyes, ...this.lids, ...pair('under'), ...this.brows]) {
      piece.position.sub(this.head.position);
      this.head.add(piece);
    }

    // A mão direita fica presa no antebraço, que levanta a partir do cotovelo.
    this.forearm = part('fore_r');
    const hand = this.hands[1];
    hand.position.sub(this.forearm.position);
    const reach = hand.position.clone().normalize();
    this.forearm.add(hand);
    this.raised.setFromUnitVectors(reach, new THREE.Vector3(0.2, 0.96, 0.22).normalize());

    // Ao acenar, os dedos ficam na direção do antebraço.
    this.palmDown = hand.quaternion.clone();
    const fingers = new THREE.Vector3(0, 0, 1).applyQuaternion(this.palmDown);
    this.palmUp = new THREE.Quaternion().setFromUnitVectors(fingers, reach).multiply(this.palmDown);

    this.root.add(part('body'), ...pair('arm'), part('fore_l'), this.forearm, this.hands[0], this.head);
    this.rest = this.hands.map((piece) => piece.position.y);
    this.browRest = this.brows.map((piece) => piece.position.y);
  }

  greet() {
    this.hello.start();
  }

  /** `x` e `y`, de -1 a 1, apontam para o cursor; `idle` é quando ele está parado. */
  update(dt: number, x: number, y: number, idle: boolean, attentive: boolean) {
    this.t += dt;
    const { t, head } = this;
    if (attentive) this.greet();
    const hello = this.hello.step(dt);

    // Sozinho, ele trabalha uns segundos no notebook e depois olha para a página.
    this.mood = idle ? this.mood + dt : 0;
    const working = idle && this.mood % 11 > 4.5 && hello < 0.1;
    this.work = damp(this.work, working ? 1 : 0, 2.6, dt);
    const seekX = idle ? sinus(t * 0.31) * 0.16 * (1 - this.work) : x;
    const seekY = idle ? -0.05 : y;

    // Os olhos chegam antes; a cabeça vem atrás.
    const lookX = clamp(seekX, -1, 1) * (1 - this.work);
    const lookY = clamp(seekY, -1, 1) * (1 - this.work) - this.work * 0.95;
    this.eyes.forEach((eye) => {
      eye.rotation.y = damp(eye.rotation.y, clamp(lookX * 0.42, -0.34, 0.34), 10, dt);
      eye.rotation.x = damp(eye.rotation.x, clamp(-lookY * 0.26, -0.22, 0.24), 10, dt);
    });
    head.rotation.y = damp(head.rotation.y, lookX * 0.46 + 0.1, 3.4, dt);
    head.rotation.x = damp(head.rotation.x, -lookY * 0.15, 3.4, dt);
    head.rotation.z = sinus(t * 0.7) * 0.012 - head.rotation.y * 0.05 + hello * 0.05;

    // Pálpebras: descem ao piscar e um pouco quando ele olha para baixo.
    const shut = 1 - this.blink.step(dt);
    const heavy = Math.max(0, this.eyes[0].rotation.x) * 0.9;
    this.lids.forEach((lid) => (lid.rotation.x = Math.min(SHUT, shut * SHUT + heavy)));
    this.brows.forEach((brow, i) => {
      brow.position.y = this.browRest[i] + hello * 0.035 - shut * 0.012 + sinus(t * 0.43) * 0.006;
    });

    const breath = sinus(t * 1.45);
    this.root.position.y = breath * 0.008;
    this.root.scale.set(1, 1 + breath * 0.0025, 1);

    // Digitando: dedos em ritmos diferentes, com pausas.
    const pace = ease(sinus(t * 0.8) * 1.6 + 0.6) * (0.25 + this.work * 0.75);
    const free = 1 - hello;
    this.hands[0].position.y = this.rest[0] + Math.max(0, sinus(t * 11)) * 0.035 * pace;
    this.hands[1].position.y = this.rest[1] + Math.max(0, sinus(t * 12.7 + 1.4)) * 0.035 * pace * free;

    // Aceno: sobe o antebraço, balança a mão e volta ao teclado.
    this.swing.setFromAxisAngle(FRONT, sinus(t * 6.4) * 0.2 * ease((hello - 0.55) / 0.45));
    this.forearm.quaternion.copy(this.down).slerp(this.raised, hello).premultiply(this.swing);
    this.hands[1].quaternion.copy(this.palmDown).slerp(this.palmUp, hello);
  }
}

const FRONT = new THREE.Vector3(0, 0, 1);
const sinus = Math.sin;
/** Quanto a pálpebra de cima gira até encostar na de baixo. */
const SHUT = 1.36;
