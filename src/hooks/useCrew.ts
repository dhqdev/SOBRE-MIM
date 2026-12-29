import { useEffect, type RefObject } from 'react';
import { canRun3D } from '@/lib/scene3d';

/**
 * Dá vida aos bonecos dos cartões dentro de `root`. O 3D só é baixado quando o
 * primeiro cartão está chegando; até lá, e quando não dá para usar, fica a imagem.
 */
export const useCrew = (root: RefObject<HTMLElement>) => {
  useEffect(() => {
    const canvases = [...(root.current?.querySelectorAll<HTMLCanvasElement>('canvas[data-toy]') ?? [])];
    if (!canvases.length || !canRun3D()) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.disconnect();
        import('@/stage/crew')
          .then(({ createCrew }) => (gone ? undefined : createCrew(canvases)))
          .then((dispose) => {
            if (gone) dispose?.();
            else stop = dispose;
          })
          // Sem os modelos, a imagem parada continua no lugar.
          .catch(() => undefined);
      },
      { rootMargin: '600px 0px' },
    );
    canvases.forEach((canvas) => near.observe(canvas));
    return () => {
      gone = true;
      near.disconnect();
      stop?.();
    };
  }, [root]);
};
