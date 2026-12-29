import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import WorldPicture from '@/components/WorldPicture';
import { useTilt } from '@/hooks/useTilt';
import { diveIntoWorld, fetchWorld } from '@/lib/dive';
import { wantsMotion } from '@/lib/scene3d';
import { PAGES } from '@/lib/seo';

/**
 * A entrada do mundo 3D: uma janela com o sítio acontecendo lá dentro, de dia no
 * tema claro e de noite no escuro. O filme é do próprio mundo
 * (scripts/filma-sitio.mjs) e só é baixado depois da página; antes dele, com
 * economia de dados ou com movimento reduzido, fica a imagem parada.
 */
const WorldWindow = () => {
  const sceneRef = useTilt<HTMLDivElement>();
  const viewRef = useRef<HTMLSpanElement>(null);
  const diving = useRef(false);
  const navigate = useNavigate();
  const [film, setFilm] = useState<string>();
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!wantsMotion()) return;
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    const choose = () => {
      setPlaying(false);
      setFilm(`/media/sitio/janela-${dark.matches ? 'noite' : 'dia'}.mp4`);
    };
    if (document.readyState === 'complete') choose();
    else window.addEventListener('load', choose, { once: true });
    dark.addEventListener('change', choose);
    return () => {
      window.removeEventListener('load', choose);
      dark.removeEventListener('change', choose);
    };
  }, []);

  const enter = (event: MouseEvent) => {
    const newTab = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (newTab || !viewRef.current || !wantsMotion()) return;
    event.preventDefault();
    if (diving.current) return;
    diving.current = true;
    void diveIntoWorld(viewRef.current, () => navigate(PAGES.world.path));
  };

  return (
    <div ref={sceneRef} className="scene portal-scene appear">
      <Link to={PAGES.world.path} onPointerEnter={fetchWorld} onClick={enter} data-tilt="9" className="tilt portal">
        <span aria-hidden="true" className="portal-glow" />
        <span aria-hidden="true" className="portal-rim" />
        <span ref={viewRef} aria-hidden="true" className="portal-view">
          <span className="portal-land">
            <WorldPicture className="h-full w-full" />
            {film && (
              <video
                key={film}
                src={film}
                autoPlay
                muted
                loop
                playsInline
                disablePictureInPicture
                tabIndex={-1}
                onPlaying={() => setPlaying(true)}
                data-on={playing ? 'sim' : undefined}
              />
            )}
          </span>
        </span>
        <span className="portal-chip">
          Entrar no meu mundo
          <span aria-hidden="true" className="portal-arrow">
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.4} />
          </span>
        </span>
      </Link>
    </div>
  );
};

export default WorldWindow;
