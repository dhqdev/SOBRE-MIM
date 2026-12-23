import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { trajectory } from '@/lib/milestones';

/**
 * Trajetória resumida. A linha se desenha conforme a pessoa rola: a posição vai
 * para o CSS (--p, em .timeline), sem renderizar de novo.
 */
const Trajectory = ({ onOpenExperiences }: { onOpenExperiences: () => void }) => {
  const listRef = useRef<HTMLOListElement>(null);
  const calm = usePrefersReducedMotion();

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const update = () => {
      // As linhas param no último ponto, e não no fim do último texto.
      const last = list.lastElementChild as HTMLElement;
      list.style.setProperty('--end', `${last.offsetHeight - 15}px`);
      if (calm) {
        list.style.removeProperty('--p');
        return;
      }
      const rect = list.getBoundingClientRect();
      const progress = (window.innerHeight * 0.72 - rect.top) / rect.height;
      list.style.setProperty('--p', String(Math.min(1, Math.max(0, progress))));
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [calm]);

  return (
    <section id="trajetoria" aria-labelledby="titulo-trajetoria" className="wrap two-columns">
      <div>
        <h2 id="titulo-trajetoria" className="section-title">
          Trajetória
        </h2>
        <p className="aside">Trabalho com Python, Frappe, TypeScript, React, Vue, Node, Docker e n8n.</p>
        <button type="button" onClick={onOpenExperiences} className="link-line mt-2 text-[17px]">
          Eventos: Nubank e EXPOMAFE
        </button>
      </div>

      <ol ref={listRef} className="timeline relative grid list-none gap-8 p-0 desk:gap-11">
        {trajectory.map((step) => (
          <li key={step.title} className="relative grid gap-0.5 pl-8 desk:grid-cols-[76px_1fr] desk:gap-5 desk:pl-10">
            <span
              aria-hidden="true"
              className={`absolute left-0 top-[9px] z-[1] h-3 w-3 rounded-full ${
                step.current ? 'bg-accent' : 'bg-background shadow-[inset_0_0_0_2px_hsl(var(--foreground))]'
              }`}
            />
            <time className="text-muted-foreground">{step.year}</time>
            <div>
              <h3 className="text-balance text-[21px] font-semibold leading-[1.35] tracking-[-0.015em]">{step.title}</h3>
              <p className="text-[17px]">{step.place}</p>
              <p className="max-w-[560px] text-[17px] text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default Trajectory;
