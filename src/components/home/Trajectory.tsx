import { useRef } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useScrollFrame } from '@/hooks/useScrollFrame';
import { trajectory } from '@/lib/milestones';

/**
 * Trajetória em cinco objetos. A linha se desenha conforme a pessoa rola: a
 * posição vai para o CSS (--p, em .timeline), sem renderizar de novo.
 */
const Trajectory = ({ onOpenExperiences }: { onOpenExperiences: () => void }) => {
  const listRef = useRef<HTMLOListElement>(null);
  const calm = usePrefersReducedMotion();

  useScrollFrame(() => {
    const list = listRef.current;
    if (!list) return;
    const box = list.getBoundingClientRect();
    const view = window.innerHeight;
    if (box.top > view || box.bottom < 0) return;
    const progress = (view * 0.9 - box.top) / (box.height * 0.6 + view * 0.3);
    list.style.setProperty('--p', Math.min(1, Math.max(0, progress)).toFixed(3));
  }, !calm);

  return (
    <section id="trajetoria" aria-labelledby="titulo-trajetoria" className="wrap pt-24 desk:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
        <h2 id="titulo-trajetoria" className="big-title">
          Trajetória
        </h2>
        <button type="button" onClick={onOpenExperiences} className="link-line text-[17px]">
          Eventos: Nubank e EXPOMAFE
        </button>
      </div>

      <ol ref={listRef} className="timeline mt-8 desk:mt-12">
        {trajectory.map((step) => (
          <li key={step.title} className="step">
            <img src={step.image} alt="" width={360} height={360} loading="lazy" decoding="async" className="step-image" />
            <span aria-hidden="true" className={`step-dot ${step.current ? 'bg-accent' : 'bg-foreground'}`} />
            <div className="step-text">
              <time className={`text-[16px] font-medium ${step.current ? 'text-accent' : 'text-muted-foreground'}`}>{step.year}</time>
              <h3 className="text-balance text-[19px] font-semibold leading-[1.25] tracking-[-0.015em]">{step.title}</h3>
              <p className="text-[16.5px] text-muted-foreground">{step.place}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default Trajectory;
