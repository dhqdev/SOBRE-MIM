import { useReveal } from '@/hooks/useReveal';
import { SIGNATURE } from '@/lib/signature';

/**
 * A assinatura do David se escrevendo sozinha quando o contato aparece: cada
 * traço é desenhado em sequência e, no fim, a tinta preenche tudo. Os tempos
 * ficam no index.css (.signature).
 */
const Signature = ({ className = '' }: { className?: string }) => {
  const ref = useReveal<SVGSVGElement>(0.4);

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${SIGNATURE.width} ${SIGNATURE.height}`}
      className={`signature h-auto overflow-visible ${className}`}
      role="img"
      aria-label="Assinatura de David Fernandes"
    >
      {SIGNATURE.paths.map((d, index) => (
        <path key={index} d={d} pathLength={1} style={{ '--i': index } as React.CSSProperties} />
      ))}
    </svg>
  );
};

export default Signature;
