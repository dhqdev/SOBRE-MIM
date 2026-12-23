/**
 * Endereço e textos que o Google e as redes sociais leem. O build usa isto para
 * escrever um HTML pronto por página (scripts/prerender.mjs), e o navegador para
 * trocar o título ao navegar.
 *
 * Ao registrar o domínio próprio, troque o SITE_URL aqui e o endereço em
 * index.html, public/sitemap.xml e public/robots.txt.
 */
export const SITE_URL = 'https://sobre-mim-nine-gold.vercel.app';
export const ROLE = 'Engenheiro de software';

export interface Page {
  path: string;
  title: string;
  description: string;
  /** Fora do Google (página de erro). */
  hidden?: boolean;
  /** Sempre no tema escuro, seja qual for o do aparelho. */
  dark?: boolean;
  /** Só o cabeçalho sai pronto; o conteúdo depende do navegador (WebGL). */
  shellOnly?: boolean;
}

export const PAGES = {
  home: {
    path: '/',
    title: `David Fernandes, ${ROLE.toLowerCase()} | Sistemas de gestão e agentes de IA`,
    description:
      'Desenvolvo sistemas de gestão e agentes de IA. Lidero o módulo financeiro de um ERP na GRV Software e criei o Comandou, o MeuPlanejai e outros projetos. Veja as telas e fale comigo.',
  },
  lab: {
    path: '/laboratorio',
    title: 'Laboratório | David Fernandes',
    description:
      'O lado de quem programa: um terminal para brincar, o mapa do meu código no GitHub e os commits mais recentes.',
  },
  world: {
    path: '/sitio',
    title: 'Sítio do David | Portfólio em 3D',
    description:
      'Um sítio em 3D para explorar no navegador: cada projeto virou um brinquedo do parque. Dá para montar nos bichos, remar no lago e pilotar o avião.',
    dark: true,
    shellOnly: true,
  },
  notFound: {
    path: '/404',
    title: 'Página não encontrada | David Fernandes',
    description: 'Esta página não existe.',
    hidden: true,
  },
} satisfies Record<string, Page>;
