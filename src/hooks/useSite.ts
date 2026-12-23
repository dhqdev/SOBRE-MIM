import { useOutletContext } from 'react-router-dom';

export interface SiteContext {
  openExperiences: () => void;
}

/** O que a moldura (SiteLayout) oferece às páginas. */
export const useSite = () => useOutletContext<SiteContext>();
