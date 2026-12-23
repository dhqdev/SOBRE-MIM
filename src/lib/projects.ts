/** Fundo do cartão de cada projeto. As cores ficam no index.css, em --tint-*. */
export type Tint = 'laranja' | 'lilas' | 'verde' | 'azul' | 'noite';

export interface Project {
  name: string;
  /** Duas ou três palavras: aparece na paleta (Ctrl K), no terminal e no sítio. */
  tagline: string;
  /** A frase que aparece na página. */
  summary: string;
  link: string;
  /** Repositório do código, quando o link principal é o produto no ar. */
  repo?: string;
  tags: string[];
}

export interface Shot {
  /** Nome da aba; só faz falta quando o projeto tem mais de uma tela. */
  label: string;
  src: string;
  /** A mesma tela no tema escuro, quando o projeto tem uma. */
  dark?: string;
  alt: string;
  width: number;
  height: number;
}

export interface FeaturedProject extends Project {
  tint: Tint;
  shots: Shot[];
  /** Largura da tela dentro do cartão, em px. */
  shotWidth?: number;
}

/** Projetos em destaque. O primeiro ocupa a largura toda e pode ter várias telas. */
export const featuredProjects: FeaturedProject[] = [
  {
    name: 'Comandou',
    tagline: 'Sistema para restaurantes',
    summary:
      'Sistema completo para restaurantes: pedidos, salão, cozinha, caixa e nota fiscal. Continua vendendo sem internet.',
    link: 'https://github.com/dhqdev/comandou',
    tags: ['Restaurantes', 'PDV', 'Nota fiscal'],
    tint: 'laranja',
    shots: [
      {
        label: 'Pedidos',
        src: '/media/projects/comandou-pdv.webp',
        dark: '/media/projects/comandou-pdv-escuro.webp',
        alt: 'Tela de pedidos do Comandou, com mesas em cima e pedidos por etapa embaixo',
        width: 1440,
        height: 900,
      },
      {
        label: 'Salão',
        src: '/media/projects/comandou-salao.webp',
        alt: 'Mapa do salão do Comandou, com mesas livres e ocupadas',
        width: 1440,
        height: 900,
      },
      {
        label: 'Cozinha',
        src: '/media/projects/comandou-cozinha.webp',
        alt: 'Fila da cozinha do Comandou, em três colunas',
        width: 1440,
        height: 900,
      },
      {
        label: 'Financeiro',
        src: '/media/projects/comandou-financeiro.webp',
        alt: 'Financeiro do Comandou, com saldo do mês e gráfico',
        width: 1440,
        height: 900,
      },
    ],
  },
  {
    name: 'MeuPlanejai',
    tagline: 'Assistente pessoal no WhatsApp',
    summary:
      'Assistente pessoal no WhatsApp: anota gastos, marca lembretes e pesquisa na internet com um time de agentes de IA.',
    link: 'https://meuplanejai.com/',
    tags: ['SaaS', 'WhatsApp', 'Agentes de IA'],
    tint: 'lilas',
    shotWidth: 980,
    shots: [
      {
        label: 'Painel',
        src: '/media/projects/meuplanejai.webp',
        alt: 'Painel do MeuPlanejai, com gastos do mês, agenda e a conversa no WhatsApp',
        width: 1600,
        height: 686,
      },
    ],
  },
  {
    name: 'Tekvosoft Chat',
    tagline: 'Atendimento via WhatsApp',
    summary: 'Vários atendentes no mesmo número de WhatsApp, com filas, chatbot de IA e kanban.',
    // chat.tekvosoft.com não respondeu em 23/12/2026. Quando o endereço certo
    // estiver confirmado, ele entra em `link` e o repositório vai para `repo`.
    link: 'https://github.com/tekvosoft-chat/tekvosoft',
    tags: ['Node.js', 'TypeScript', 'React', 'WhatsApp', 'Socket.IO'],
    tint: 'verde',
    shots: [
      {
        label: 'Conversas',
        src: '/media/projects/tekvosoft-chat-tela.webp',
        alt: 'Caixa de conversas do Tekvosoft Chat, com lista de clientes e uma conversa aberta',
        width: 998,
        height: 648,
      },
    ],
  },
  {
    name: 'Manutenção de Ativos',
    tagline: 'Gestão de manutenção',
    summary:
      'Ativos, custos e manutenções preventivas, com alertas de vencimento, relatório em PDF e assinatura por Pix.',
    link: 'https://github.com/dhqdev/manutencao-ativos',
    tags: ['Gestão', 'Manutenção', 'Pix'],
    tint: 'azul',
    // Um pouco menor que as outras, para o gráfico caber no cartão.
    shotWidth: 640,
    shots: [
      {
        label: 'Painel',
        src: '/media/projects/manutencao-ativos-tela.webp',
        alt: 'Painel do sistema de manutenção, com ativos cadastrados, vencimentos e gráfico de gastos por mês',
        width: 1038,
        height: 604,
      },
    ],
  },
  {
    name: 'Meta-Bot',
    tagline: 'Escritório de trading com IA',
    summary:
      'Escritório de trading com oito agentes de IA que leem notícias, controlam o risco e operam no MetaTrader 5.',
    link: 'https://github.com/dhqdev/meta-bot',
    tags: ['Python', 'FastAPI', 'React', 'Agentes de IA', 'MetaTrader 5'],
    tint: 'noite',
    shots: [
      {
        label: 'Escritório',
        src: '/media/projects/meta-bot-tela.webp',
        alt: 'Escritório em pixel art do Meta-Bot, com os agentes trabalhando e a conversa ao lado',
        width: 1440,
        height: 900,
      },
    ],
  },
];

/** A lista "Mais projetos": uma linha para cada. */
export const moreProjects: Project[] = [
  {
    name: 'PostOp',
    tagline: 'Vídeos para o TikTok',
    summary: 'Cria vídeos verticais e publica no TikTok, com cortes por IA.',
    link: 'https://github.com/dhqdev/postop',
    tags: ['Vídeo', 'TikTok', 'IA'],
  },
  {
    name: 'WinMac',
    tagline: 'Visual de Mac no Windows',
    summary: 'Dá cara de Mac ao Windows: dock, barra de menus e widgets.',
    link: 'https://github.com/dhqdev/winmac',
    tags: ['Windows', 'Desktop'],
  },
  {
    name: 'NetPet',
    tagline: 'Rede social de pets',
    summary: 'Rede social em que o perfil é do pet, com serviços por perto.',
    link: 'https://github.com/dhqdev/netpet',
    tags: ['Rede social', 'Pets'],
  },
  {
    name: 'Memora',
    tagline: 'Diário com IA',
    summary: 'Diário para celular com uma companheira de IA que responde.',
    link: 'https://github.com/dhqdev/memora',
    tags: ['Celular', 'IA'],
  },
  {
    name: 'Casa 43',
    tagline: 'Casa em 3D',
    summary: 'Passeio em 3D por uma casa inteira, feito a partir da planta.',
    link: 'https://github.com/dhqdev/home',
    tags: ['3D'],
  },
  {
    name: 'Bubu',
    tagline: 'Bichinho virtual',
    summary: 'Bichinho virtual com rede neural própria, que aprende com você.',
    link: 'https://github.com/dhqdev/Bubu',
    tags: ['Rede neural', 'IA'],
  },
  {
    name: 'OpenWii',
    tagline: 'Celular vira controle',
    summary: 'Jogos no computador, com o celular no lugar do controle.',
    link: 'https://github.com/dhqdev/Wii',
    tags: ['Jogos', 'Celular'],
  },
  {
    name: 'Flappy Bird IA',
    tagline: 'IA que aprende a jogar',
    summary: 'Cinquenta passarinhos que aprendem a jogar sozinhos.',
    link: 'https://github.com/dhqdev/Projeto_FlappyBird',
    tags: ['Python', 'IA', 'Algoritmo Genético', 'Rede Neural'],
  },
  {
    name: 'Encontro com Deus',
    tagline: 'Site de retiro',
    summary: 'Site do retiro, com inscrição online e assistente de IA.',
    link: 'https://encontro-com-deus.vercel.app/',
    tags: ['React', 'TypeScript', 'IA'],
  },
  {
    name: 'BCI-ON1',
    tagline: 'Automação Servopa',
    summary: 'Robô que envia lances no Servopa e avisa o cliente no WhatsApp.',
    link: 'https://github.com/dhqdev/bci-on1',
    tags: ['Automação', 'Python', 'Selenium'],
  },
];

export const projects: Project[] = [...featuredProjects, ...moreProjects];
