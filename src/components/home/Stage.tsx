import { useEffect, useRef, useState } from 'react';
import { projectAnchor, projects } from '@/lib/projects';
import { canRun3D } from '@/lib/scene3d';

const NAMES = Object.fromEntries(projects.map((project) => [project.slug, project.name]));

/** Leva até o cartão do projeto, e o boneco de lá recebe a pessoa. */
const showProject = (slug: string) => {
  const card = document.getElementById(projectAnchor(slug));
  if (!card) return;
  card.scrollIntoView({ block: 'center' });
  card.dataset.lit = 'sim';
  window.setTimeout(() => delete card.dataset.lit, 2600);
};

const PHONE = '(max-width: 859px)';

/**
 * A cena 3D da abertura: o David na mesa e os bonecos dos projetos em volta. Uma
 * foto dela aparece junto com a página; o three.js só é baixado depois, e a cena
 * viva entra no mesmo lugar. Sem WebGL, com economia de dados ou com movimento
 * reduzido, fica a foto.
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
    <div className="stage" data-mode={mode}>
      <picture className="contents">
        <source srcSet="/media/3d/abertura-escuro-celular.webp" media={`${PHONE} and (prefers-color-scheme: dark)`} />
        <source srcSet="/media/3d/abertura-claro-celular.webp" media={PHONE} />
        <source srcSet="/media/3d/abertura-escuro.webp" media="(prefers-color-scheme: dark)" />
        <img
          src="/media/3d/abertura-claro.webp"
          alt="David em 3D, na mesa dele, com os bonecos dos projetos em volta"
          width={1280}
          height={1200}
          className="stage-still"
        />
      </picture>
      {mode !== 'imagem' && (
        <>
          <canvas ref={canvasRef} aria-hidden="true" className="stage-canvas" />
          <span ref={labelRef} aria-hidden="true" data-on="nao" className="stage-label" />
        </>
      )}
      <p className="stage-hint">Cada boneco é um projeto</p>
    </div>
  );
};

export default Stage;
