/**
 * Última etapa do `npm run build`: grava um HTML pronto para cada página, com o
 * texto e o cabeçalho dela. Assim o Google e as redes sociais leem o conteúdo
 * sem precisar de JavaScript, e um endereço errado recebe o 404.html, que a
 * Vercel entrega com o código 404.
 */
import { readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const server = new URL('dist-ssr/', root);
const { pages, renderBody, renderHead } = await import(new URL('entry-server.js', server).href);

const template = await readFile(new URL('dist/index.html', root), 'utf8');
const slots = [/<!--head-->[\s\S]*?<!--\/head-->/, '<div id="root"></div>', '<html lang="pt-BR">'];
for (const slot of slots) {
  if (!(slot instanceof RegExp ? slot.test(template) : template.includes(slot))) {
    throw new Error(`index.html não tem mais o trecho ${slot}: a página sairia incompleta`);
  }
}

for (const page of pages) {
  const body = await renderBody(page);
  // Funções no replace: um "$" no texto não pode virar comando de substituição.
  const html = template
    .replace(slots[0], () => renderHead(page))
    .replace(slots[1], () => `<div id="root">${body}</div>`)
    .replace(slots[2], () => (page.dark ? '<html lang="pt-BR" data-theme="dark">' : slots[2]));
  const file = page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`;
  await writeFile(new URL(`dist/${file}`, root), html);
  console.log(`dist/${file}  ${(html.length / 1024).toFixed(1)} kB`);
}

await rm(fileURLToPath(server), { recursive: true, force: true });
