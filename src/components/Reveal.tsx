import { useReveal } from '@/hooks/useReveal';

interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'li' | 'section';
}

/** Bloco que aparece uma vez, subindo um pouco, quando entra na tela. */
const Reveal = ({ as = 'div', ...rest }: RevealProps) => {
  const ref = useReveal<HTMLElement>();
  const Tag = as as React.ElementType;
  return <Tag ref={ref} {...rest} />;
};

export default Reveal;
