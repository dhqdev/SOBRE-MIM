import { useEffect, useRef } from 'react';

interface Pose {
  x: number;
  y: number;
  toX: number;
  toY: number;
}

/**
 * Inclina em 3D o cartão (`data-tilt`) que está debaixo do mouse. Um ouvinte só,
 * no contêiner; o movimento amortecido vai para o CSS em --rx e --ry (.tilt).
 */
export const useTilt = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;

    const poses = new Map<HTMLElement, Pose>();
    let current: HTMLElement | null = null;
    let frame = 0;
    let before = 0;

    const tick = (time: number) => {
      const step = 1 - Math.exp(-Math.min(50, time - before) / 90);
      before = time;
      poses.forEach((pose, card) => {
        pose.x += (pose.toX - pose.x) * step;
        pose.y += (pose.toY - pose.y) * step;
        if (card !== current && Math.abs(pose.x) + Math.abs(pose.y) < 0.02) {
          card.style.removeProperty('--rx');
          card.style.removeProperty('--ry');
          poses.delete(card);
          return;
        }
        card.style.setProperty('--rx', `${pose.x.toFixed(2)}deg`);
        card.style.setProperty('--ry', `${pose.y.toFixed(2)}deg`);
      });
      frame = poses.size ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const leave = () => {
      const pose = current && poses.get(current);
      if (pose) pose.toX = pose.toY = 0;
      current = null;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const card = (event.target as HTMLElement).closest<HTMLElement>('[data-tilt]');
      if (card !== current) leave();
      if (!card) return;
      current = card;
      const box = card.getBoundingClientRect();
      const strength = Number(card.dataset.tilt) || 7;
      const pose = poses.get(card) ?? { x: 0, y: 0, toX: 0, toY: 0 };
      pose.toX = ((event.clientY - box.top) / box.height - 0.5) * -strength;
      pose.toY = ((event.clientX - box.left) / box.width - 0.5) * strength;
      poses.set(card, pose);
      start();
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', leave);
    return () => {
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return ref;
};
