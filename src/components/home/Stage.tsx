import { useEffect, useRef, useState } from 'react';
import { projectAnchor, projects } from '@/lib/projects';

const NAMES = Object.fromEntries(projects.map((project) => [project.slug, project.name]));

const canRun3D = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return false;
  const probe = document.createElement('canvas').getContext('webgl2');
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!probe;
};

/** Leva até o cartão do projeto e faz o boneco dele pular. */
const showProject = (slug: string) => {
  const card = document.getElementById(projectAnchor(slug));
  if (!card) return;
  card.scrollIntoView({ block: 'center' });
  card.dataset.lit = 'sim';
  window.setTimeout(() => delete card.dataset.lit, 2600);
};

/**
 * A cena 3D da abertura: o David na mesa e os bonecos dos projetos em volta. O
 * three.js só é baixado depois que a página já apareceu. Sem WebGL, com
 * economia de dados ou com movimento reduzido, fica uma imagem parada.
 */
const Stage = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<'espera' | 'vivo' | 'imagem'>('espera');

  useEffect(() => {
    const canvas = canvasRef.current;
    const label = labelRef.current;
    if (!canvas || !label) return;
    if (!canRun3D()) {
      setMode('imagem');
      return;
    }
    let stop: (() => void) | undefined;
    let gone = false;
    import('@/stage/engine')
      .then(({ createStage }) =>
        createStage({ canvas, label, names: NAMES, onPick: showProject, onReady: () => !gone && setMode('vivo') }),
      )
      .then((dispose) => {
        if (gone) dispose();
        else stop = dispose;
      })
      .catch(() => !gone && setMode('imagem'));
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  return (
    <div className="stage">
      {mode === 'imagem' ? (
        <img src="/media/3d/david.webp" alt="David em 3D, na mesa dele com um notebook" width={1200} height={1100} className="stage-still" />
      ) : (
        <>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="David em 3D, na mesa dele, com os bonecos dos projetos em volta"
            className="stage-canvas"
          />
          <span ref={labelRef} aria-hidden="true" data-on="nao" className="stage-label" />
        </>
      )}
      <p className={`stage-hint ${mode === 'vivo' ? 'opacity-100' : 'opacity-0'}`}>Cada boneco é um projeto. Clique em um.</p>
    </div>
  );
};

export default Stage;
