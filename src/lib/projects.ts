export interface Project {
  /** Nome dos arquivos de imagem, da âncora na página e do boneco na abertura (src/stage/cast.ts). */
  slug: string;
  name: string;
  /** Duas ou três palavras: aparece na paleta (Ctrl K), no terminal e no sítio. */
  tagline: string;
  /** A frase que aparece no cartão. */
  summary: string;
  link: string;
  /** Repositório do código, quando o link principal é o produto no ar. */
  repo?: string;
  tags: string[];
  /** Cor do cartão, de 0 a 360. O tema decide se ela sai clara ou escura (.tile, no index.css). */
  hue: number;
  /** Descrição da imagem do cartão. */
  alt: string;
}

export interface Screen {
  label: string;
  image: string;
  alt: string;
}

/** A tela do projeto dentro de um aparelho em 3D (scripts/3d/devices.py). */
export const coverOf = (slug: string) => `/media/3d/telas/${slug}.webp`;
export const COVER_SIZE = { width: 1080, height: 778 };

/** O boneco do projeto (scripts/3d/toys.py). */
export const toyOf = (slug: string) => `/media/3d/bonecos/${slug}.webp`;
export const TOY_SIZE = 480;

export const projectAnchor = (slug: string) => `projeto-${slug}`;

/** As telas do primeiro projeto, uma por aba. */
export const leadScreens: Screen[] = [
  { label: 'Pedidos', image: coverOf('comandou'), alt: 'Tela de pedidos do Comandou, com mesas em cima e pedidos por etapa embaixo' },
  { label: 'Salão', image: coverOf('comandou-salao'), alt: 'Mapa do salão do Comandou, com mesas livres e ocupadas' },
  { label: 'Cozinha', image: coverOf('comandou-cozinha'), alt: 'Fila da cozinha do Comandou, em três colunas' },
  { label: 'Financeiro', image: coverOf('comandou-financeiro'), alt: 'Financeiro do Comandou, com saldo do mês e gráfico' },
];

/** Projetos em destaque. O primeiro ocupa a largura toda. */
export const featuredProjects: Project[] = [
  {
    slug: 'comandou',
    name: 'Comandou',
    tagline: 'Sistema para restaurantes',
    summary: 'Do pedido à nota fiscal. Vende até sem internet.',
    link: 'https://github.com/dhqdev/comandou',
    tags: ['Restaurantes', 'PDV', 'Nota fiscal'],
    hue: 26,
    alt: 'Tela de pedidos do Comandou em um computador, com mesas e pedidos por etapa',
  },
  {
    slug: 'meuplanejai',
    name: 'MeuPlanejai',
    tagline: 'Assistente pessoal no WhatsApp',
    summary: 'Anota gastos, marca lembretes e pesquisa por você, direto no WhatsApp.',
    link: 'https://meuplanejai.com/',
    tags: ['SaaS', 'WhatsApp', 'Agentes de IA'],
    hue: 262,
    alt: 'Painel do MeuPlanejai, com gastos do mês, agenda e a conversa no WhatsApp',
  },
  {
    slug: 'tekvosoft-chat',
    name: 'Tekvosoft Chat',
    tagline: 'Atendimento via WhatsApp',
    summary: 'Uma equipe inteira no mesmo número, com filas e chatbot.',
    // chat.tekvosoft.com não respondeu em 23/12/2026. Quando o endereço certo
    // estiver confirmado, ele entra em `link` e o repositório vai para `repo`.
    link: 'https://github.com/tekvosoft-chat/tekvosoft',
    tags: ['Node.js', 'TypeScript', 'React', 'WhatsApp', 'Socket.IO'],
    hue: 148,
    alt: 'Caixa de conversas do Tekvosoft Chat em um notebook',
  },
  {
    slug: 'manutencao-ativos',
    name: 'Manutenção de Ativos',
    tagline: 'Gestão de manutenção',
    summary: 'Avisa antes de o equipamento parar.',
    link: 'https://github.com/dhqdev/manutencao-ativos',
    tags: ['Gestão', 'Manutenção', 'Pix'],
    hue: 216,
    alt: 'Painel do sistema de manutenção, com ativos, vencimentos e gráfico de gastos',
  },
  {
    slug: 'meta-bot',
    name: 'Meta-Bot',
    tagline: 'Escritório de trading com IA',
    summary: 'Oito agentes de IA dividem um escritório de trading.',
    link: 'https://github.com/dhqdev/meta-bot',
    tags: ['Python', 'FastAPI', 'React', 'Agentes de IA', 'MetaTrader 5'],
    hue: 246,
    alt: 'Escritório em pixel art do Meta-Bot, com os agentes trabalhando',
  },
];

/** Os outros projetos, em cartões menores. */
export const moreProjects: Project[] = [
  {
    slug: 'postop',
    name: 'PostOp',
    tagline: 'Vídeos para o TikTok',
    summary: 'Cria vídeos e publica no TikTok.',
    link: 'https://github.com/dhqdev/postop',
    tags: ['Vídeo', 'TikTok', 'IA'],
    hue: 356,
    alt: 'Três vídeos animados feitos pelo PostOp, em três celulares',
  },
  {
    slug: 'winmac',
    name: 'WinMac',
    tagline: 'Visual de Mac no Windows',
    summary: 'Cara de Mac no Windows.',
    link: 'https://github.com/dhqdev/winmac',
    tags: ['Windows', 'Desktop'],
    hue: 206,
    alt: 'Boas-vindas do WinMac, com o mascote Pingo',
  },
  {
    slug: 'netpet',
    name: 'NetPet',
    tagline: 'Rede social de pets',
    summary: 'A rede social em que o perfil é do pet.',
    link: 'https://github.com/dhqdev/netpet',
    tags: ['Rede social', 'Pets'],
    hue: 36,
    alt: 'Três telas do NetPet: início, publicação e perfil do cachorro Paçoca',
  },
  {
    slug: 'memora',
    name: 'Memora',
    tagline: 'Diário com IA',
    summary: 'Um diário que responde.',
    link: 'https://github.com/dhqdev/memora',
    tags: ['Celular', 'IA'],
    hue: 48,
    alt: 'Linha do tempo e calendário do Memora em dois celulares',
  },
  {
    slug: 'casa-43',
    name: 'Casa 43',
    tagline: 'Casa em 3D',
    summary: 'Passeio em 3D por uma casa inteira.',
    link: 'https://github.com/dhqdev/home',
    tags: ['3D'],
    hue: 14,
    alt: 'Fachada da Casa 43 ao entardecer, em 3D',
  },
  {
    slug: 'bubu',
    name: 'Bubu',
    tagline: 'Bichinho virtual',
    summary: 'Bichinho virtual com rede neural própria.',
    link: 'https://github.com/dhqdev/Bubu',
    tags: ['Rede neural', 'IA'],
    hue: 334,
    alt: 'Três telas do Bubu: sala, lá fora e guarda-roupa',
  },
  {
    slug: 'openwii',
    name: 'OpenWii',
    tagline: 'Celular vira controle',
    summary: 'O celular vira controle de videogame.',
    link: 'https://github.com/dhqdev/Wii',
    tags: ['Jogos', 'Celular'],
    hue: 192,
    alt: 'Jogo de cortar frutas do OpenWii em um computador',
  },
  {
    slug: 'flappy-bird-ia',
    name: 'Flappy Bird IA',
    tagline: 'IA que aprende a jogar',
    summary: 'Cinquenta passarinhos que aprendem sozinhos.',
    link: 'https://github.com/dhqdev/Projeto_FlappyBird',
    tags: ['Python', 'IA', 'Algoritmo Genético', 'Rede Neural'],
    hue: 174,
    alt: 'Três momentos do treino, com dezenas de passarinhos voando juntos',
  },
  {
    slug: 'encontro-com-deus',
    name: 'Encontro com Deus',
    tagline: 'Site de retiro',
    summary: 'Site do retiro, com inscrição online.',
    link: 'https://encontro-com-deus.vercel.app/',
    tags: ['React', 'TypeScript', 'IA'],
    hue: 270,
    alt: 'Página inicial do site Encontro com Deus em um notebook',
  },
  {
    slug: 'bci-on1',
    name: 'BCI-ON1',
    tagline: 'Automação Servopa',
    summary: 'Robô que envia lances e avisa o cliente.',
    link: 'https://github.com/dhqdev/bci-on1',
    tags: ['Automação', 'Python', 'Selenium'],
    hue: 22,
    alt: 'Painel do BCI-ON1 em um notebook',
  },
];

export const projects: Project[] = [...featuredProjects, ...moreProjects];
