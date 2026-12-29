import { useEffect, useRef } from 'react';

type Listener = () => void;

const listeners = new Set<Listener>();
let frame = 0;

const run = () => {
  frame = 0;
  listeners.forEach((listener) => listener());
};
const schedule = () => {
  if (!frame) frame = requestAnimationFrame(run);
};

/**
 * Chama `update` ao montar e, depois, no máximo uma vez por quadro enquanto a
 * página rola ou muda de tamanho. Um único ouvinte serve para o site inteiro.
 */
export const useScrollFrame = (update: Listener, enabled = true) => {
  const latest = useRef(update);
  latest.current = update;

  useEffect(() => {
    if (!enabled) return;
    const listener = () => latest.current();
    if (!listeners.size) {
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
    }
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
      if (listeners.size) return;
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      frame = 0;
    };
  }, [enabled]);
};
