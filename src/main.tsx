import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import App from './App.tsx';
import './index.css';

const root = document.getElementById('root')!;
const app = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

// No site publicado o HTML já vem pronto e o React só assume; no `npm run dev`
// (e no sítio 3D) a página nasce aqui.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
