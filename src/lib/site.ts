import { INSTAGRAM_URL, WHATSAPP_URL } from './contact';
import { GITHUB_URL } from './github';
import { PAGES } from './seo';

export const EMAIL = 'david@tekvosoft.dev';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/david-fernandes-77a663229/';
export const CV_URL = '/CV-David.pdf';
export const CV_FILENAME = 'CV-David-Fernandes.pdf';

/** Seções do site e a página de cada uma. O id é o mesmo do HTML. */
export const SECTIONS = [
  { id: 'inicio', page: PAGES.home.path, label: 'Início', aliases: ['home', 'topo'] },
  { id: 'projetos', page: PAGES.home.path, label: 'Projetos', aliases: ['projects'] },
  { id: 'trajetoria', page: PAGES.home.path, label: 'Trajetória', aliases: ['carreira', 'timeline', 'sobre'] },
  { id: 'terminal', page: PAGES.lab.path, label: 'Terminal', aliases: ['laboratorio', 'lab'] },
  { id: 'github', page: PAGES.lab.path, label: 'GitHub', aliases: ['commits', 'mural'] },
  { id: 'contato', page: PAGES.home.path, label: 'Contato', aliases: ['contact'] },
] as const;

/** Endereço de uma seção, com a página na frente: funciona de qualquer lugar do site. */
export const sectionUrl = (section: { page: string; id: string }) => `${section.page}#${section.id}`;

export const LINKS = {
  github: GITHUB_URL,
  linkedin: LINKEDIN_URL,
  instagram: INSTAGRAM_URL,
  whatsapp: WHATSAPP_URL,
};

export const openExternal = (url: string) => {
  window.open(url, '_blank', 'noopener,noreferrer');
};

export const downloadCv = () => {
  const link = document.createElement('a');
  link.href = CV_URL;
  link.download = CV_FILENAME;
  link.click();
};

/** Copia texto; devolve false se o navegador não deixar. */
export const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * A paleta, o jogo e quem os abre conversam por eventos do window, assim nenhum
 * precisa conhecer o outro.
 */
export const OPEN_PALETTE_EVENT = 'site:open-palette';
export const OPEN_GAME_EVENT = 'site:open-game';

export const openPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));

/** Abre o Flappy Bird jogável (no sítio 3D). */
export const openGame = () => window.dispatchEvent(new Event(OPEN_GAME_EVENT));
