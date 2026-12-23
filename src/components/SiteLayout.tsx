import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Contact from './Contact';
import ErrorBoundary from './ErrorBoundary';
import ExperiencesPanel from './ExperiencesPanel';
import Header from './Header';
import ScrollManager from './ScrollManager';
import type { SiteContext } from '@/hooks/useSite';
import { OPEN_PALETTE_EVENT } from '@/lib/site';

const CommandPalette = lazy(() => import('./CommandPalette'));

/** Moldura da página inicial e do laboratório: barra, contato, paleta e painel de eventos. */
const SiteLayout = () => {
  const [experiencesOpen, setExperiencesOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  // A paleta só é baixada na primeira vez que alguém a abre.
  const [paletteWanted, setPaletteWanted] = useState(false);

  const openExperiences = useCallback(() => setExperiencesOpen(true), []);
  const closeExperiences = useCallback(() => setExperiencesOpen(false), []);

  useEffect(() => {
    if (paletteOpen) setPaletteWanted(true);
  }, [paletteOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setPaletteOpen((value) => !value);
        return;
      }
      // "/" abre a paleta, menos quando a pessoa está digitando em algum campo.
      const target = event.target as HTMLElement | null;
      const typing = target?.closest('input, textarea, [contenteditable="true"]');
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    const onOpen = () => setPaletteOpen(true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  return (
    <div className="text-[17px] leading-[1.55] desk:text-lg desk:leading-[1.55]">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-foreground focus:px-4 focus:py-2 focus:font-medium focus:text-background"
      >
        Pular para o conteúdo
      </a>

      <Header />
      <main id="conteudo" className="min-h-screen">
        <Suspense fallback={null}>
          <Outlet context={{ openExperiences } satisfies SiteContext} />
          <ScrollManager />
        </Suspense>
      </main>
      <Contact />

      <ExperiencesPanel isOpen={experiencesOpen} onClose={closeExperiences} />
      {paletteWanted && (
        <ErrorBoundary>
          <Suspense fallback={null}>
            <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} onOpenExperiences={openExperiences} />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
};

export default SiteLayout;
