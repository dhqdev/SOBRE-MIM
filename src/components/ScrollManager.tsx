import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Leva até a seção do endereço (#projetos) ou ao topo, ao trocar de página. No
 * voltar e avançar, quem cuida da posição é o navegador.
 */
const ScrollManager = () => {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    const first = previous.current === null;
    const samePage = previous.current === pathname;
    previous.current = pathname;
    if (type === 'POP' && !first) return;

    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    // `instant` ignora o scroll-behavior do CSS: a rolagem suave é só dentro da página.
    if (target) target.scrollIntoView({ behavior: samePage ? undefined : 'instant' });
    else if (!first) window.scrollTo({ top: 0, behavior: samePage ? undefined : 'instant' });
  }, [pathname, hash, key, type]);

  return null;
};

export default ScrollManager;
