import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import SiteLayout from './components/SiteLayout';
import WorldVeil from './components/WorldVeil';
import { PAGES } from './lib/seo';
import Index from './pages/Index';
import NotFound from './pages/NotFound';

// O laboratório e o mundo 3D só são baixados por quem entra neles.
const Lab = lazy(() => import('./pages/Lab'));
const World = lazy(() => import('./pages/World'));

const world = (
  <Suspense
    fallback={
      <div className="fixed inset-0">
        <WorldVeil />
      </div>
    }
  >
    <World />
  </Suspense>
);

/** As rotas do site. Quem põe o roteador em volta é o main.tsx (navegador) ou o entry-server.tsx (build). */
const App = () => (
  <Routes>
    <Route element={<SiteLayout />}>
      <Route path={PAGES.home.path} element={<Index />} />
      <Route path={PAGES.lab.path} element={<Lab />} />
    </Route>
    <Route path={PAGES.world.path} element={world} />
    {/* Endereço antigo do sítio; na Vercel, o vercel.json redireciona antes. */}
    <Route path="/ilha" element={world} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default App;
