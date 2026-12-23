import { useEffect } from 'react';
import type { Page } from '@/lib/seo';

/** Título da aba e tema da página, também para quem chega navegando por dentro do site. */
export const usePage = ({ title, dark }: Page) => {
  useEffect(() => {
    document.title = title;
    if (!dark) return;
    document.documentElement.dataset.theme = 'dark';
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [title, dark]);
};
