import { useEffect, useRef, type CSSProperties } from 'react';
import { wantsMotion } from '@/lib/scene3d';

const LINES = ['Crio sistemas', 'de gestão e', 'agentes de IA'];
const TEXT = `${LINES.join(' ')}.`;

/** Intervalo entre as ondas e quanto dura uma, em milissegundos. */
const REST = 9000;
const WAVE = 2700;

/**
 * O título. As letras chegam finas e ganham corpo uma a uma; depois, as que estão
 * perto do cursor engrossam e pegam o roxo do site (--p, de 0 a 1). De tempos em
 * tempos uma onda de luz passa por elas, também no celular (.headline, no CSS).
 */
const Headline = ({ className = '' }: { className?: string }) => {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const title = ref.current;
    if (!title || !wantsMotion()) return;
    let timer = 0;
    const wave = () => {
      // Só gasta quadro quando o título está à vista.
      if (!document.hidden && title.getBoundingClientRect().bottom > 0) title.dataset.wave = 'sim';
      timer = window.setTimeout(() => {
        delete title.dataset.wave;
        timer = window.setTimeout(wave, REST - WAVE);
      }, WAVE);
    };
    timer = window.setTimeout(wave, 3000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const title = ref.current;
    if (!title || !wantsMotion() || !window.matchMedia('(hover: hover)').matches) return;

    const letters = [...title.querySelectorAll<HTMLElement>('[data-letter]')].map((node) => ({ node, x: 0, y: 0, now: 0 }));
    let reach = 1;
    let stale = true;
    let pointer = { x: -1e4, y: -1e4 };
    let frame = 0;
    let before = 0;

    // As posições são em relação ao título, então a rolagem não as muda.
    const measure = () => {
      const box = title.getBoundingClientRect();
      reach = parseFloat(getComputedStyle(title).fontSize) * 1.25;
      letters.forEach((letter) => {
        const own = letter.node.getBoundingClientRect();
        letter.x = own.left + own.width / 2 - box.left;
        letter.y = own.top + own.height / 2 - box.top;
      });
      stale = false;
    };
    const tick = (time: number) => {
      const box = title.getBoundingClientRect();
      const step = 1 - Math.exp(-Math.min(50, time - before) / 130);
      before = time;
      let moving = false;
      letters.forEach((letter) => {
        const far = Math.hypot(pointer.x - box.left - letter.x, pointer.y - box.top - letter.y) / reach;
        const goal = far > 3 ? 0 : Math.exp(-far * far);
        if (Math.abs(goal - letter.now) < 0.004) return;
        moving = true;
        letter.now += (goal - letter.now) * step;
        letter.node.style.setProperty('--p', letter.now.toFixed(3));
      });
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      pointer = { x: event.clientX, y: event.clientY };
      if (stale) measure();
      start();
    };
    const onLeave = () => {
      pointer = { x: -1e4, y: -1e4 };
      start();
    };
    const resize = new ResizeObserver(() => (stale = true));
    resize.observe(title);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      resize.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);

  let index = 0;
  return (
    <h1 ref={ref} aria-label={TEXT} className={`headline ${className}`}>
      {LINES.map((line, row) => (
        <span key={line} aria-hidden="true" className="block whitespace-nowrap">
          {[...line].map((letter, column) => (
            <span key={column} data-letter style={{ '--i': index++ } as CSSProperties}>
              {letter}
            </span>
          ))}
          {/* O ponto roxo é o mesmo do "david." do menu. */}
          {row === LINES.length - 1 ? (
            <span className="headline-dot" style={{ '--i': index } as CSSProperties}>
              .
            </span>
          ) : (
            ' '
          )}
        </span>
      ))}
    </h1>
  );
};

export default Headline;
