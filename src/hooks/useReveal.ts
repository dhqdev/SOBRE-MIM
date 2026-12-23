import { useEffect, useRef } from 'react';

/**
 * Faz o elemento aparecer uma vez, quando entra na tela.
 *
 * O HTML já chega visível (pré-renderizado). O gancho só esconde o que ainda
 * está abaixo da tela e marca `data-reveal` como "wait" e depois "in"; o
 * movimento em si fica no index.css. Assim, sem JavaScript, com movimento
 * reduzido ou se algo falhar, nada some.
 */
export const useReveal = <T extends Element>(threshold = 0.06) => {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.setAttribute('data-reveal', 'wait');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.setAttribute('data-reveal', 'in');
        observer.disconnect();
      },
      { rootMargin: '0px 0px -8% 0px', threshold },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      element.removeAttribute('data-reveal');
    };
  }, [threshold]);

  return ref;
};
