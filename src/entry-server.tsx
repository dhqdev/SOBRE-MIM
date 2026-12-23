import { PassThrough } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from './App';
import { PAGES, SITE_URL, type Page } from './lib/seo';

/** Usado só no build (scripts/prerender.mjs): escreve o HTML de cada página. */

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const renderHead = ({ path, title, description, hidden }: Page) => {
  const url = `${SITE_URL}${path}`;
  const image = `${SITE_URL}/media/og-card.png`;
  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    hidden ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:title" content="${escape(title)}" />`,
    `<meta name="twitter:description" content="${escape(description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  ];
  return tags.join('\n    ');
};

export const renderBody = (page: Page) =>
  new Promise<string>((resolve, reject) => {
    if (page.shellOnly) return resolve('');
    let html = '';
    const output = new PassThrough();
    output.on('data', (chunk) => (html += chunk));
    output.on('end', () => resolve(html));
    const stream = renderToPipeableStream(
      <StaticRouter location={page.path}>
        <App />
      </StaticRouter>,
      // Espera as páginas carregadas sob demanda, para sair tudo escrito.
      { onAllReady: () => stream.pipe(output), onError: reject },
    );
  });

export const pages: Page[] = Object.values(PAGES);
