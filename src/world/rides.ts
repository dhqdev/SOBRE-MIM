import { projects, type Project } from '@/lib/projects';

/** Um projeto que virou brinquedo no parque: a página mostra só a frase, aqui cabe a história. */
export interface RideProject {
  project: Project;
  text: string;
  image: string;
  /** Tem versão jogável (abre o FlappyGame). */
  game?: boolean;
}

const find = (name: string): Project => {
  const project = projects.find((item) => item.name === name);
  if (!project) throw new Error(`projeto "${name}" não está em src/lib/projects.ts`);
  return project;
};

/** Na mesma ordem dos brinquedos (RIDES, em stations.ts). */
export const RIDE_PROJECTS: RideProject[] = [
  {
    project: find('Meta-Bot'),
    text: 'Um escritório de trading em pixel-art onde 8 agentes de IA trabalham juntos: a Nina lê as notícias, a Rita vigia o risco, a Estela testa estratégias, o Gustavo gerencia o plano e o Caio executa as ordens no MetaTrader 5. Eles conversam entre si, fazem reunião diária às 19h e aprendem com os próprios resultados. São 18 estratégias, backtest honesto (com slippage e comissão), conta simulada com preços reais e app PWA para acompanhar pelo celular.',
    image: '/media/projects/meta-bot.webp',
  },
  {
    project: find('Tekvosoft Chat'),
    text: 'Plataforma de atendimento com CRM e helpdesk: vários atendentes no mesmo número de WhatsApp, filas, chatbot com pipeline de IA, kanban, campanhas e agendamentos, tudo em tempo real. É multiempresa e roda em Docker.',
    image: '/media/projects/tekvosoft-chat.webp',
  },
  {
    project: find('Flappy Bird IA'),
    text: '🤖 Ensinei uma IA a zerar o Flappy Bird — e ela aprendeu sozinha! Criei um experimento em Python onde 50 passarinhos-IA jogam Flappy Bird ao mesmo tempo. Eles evoluem, cruzam genes, sofrem mutação e ficam cada vez mais inteligentes. Depois de algumas gerações, começam a dominar o jogo com uma precisão absurda. Usei Algoritmo Genético, Rede Neural (4-5-1), Python + Pygame + NumPy. Resultado? Aprendizado 100% autônomo, zero jogadas humanas.',
    image: '/media/flappy-bird-poster.webp',
    game: true,
  },
  {
    project: find('MeuPlanejai'),
    text: 'Um assistente pessoal que vive no WhatsApp: você manda uma mensagem e ele anota o gasto, marca o lembrete na agenda ou pesquisa na internet, com um time de agentes de IA por trás. No painel, dá para ver para onde vai o dinheiro e acompanhar as metas.',
    image: '/media/projects/planejai.webp',
  },
  {
    project: find('Encontro com Deus'),
    text: 'Site oficial do retiro espiritual Encontro com Deus - Um ministério de transformação dedicado a promover experiências profundas de renovação espiritual, cura e reconexão com Deus. TypeScript e React, com inteligência artificial que conversa e aconselha a pessoa.',
    image: '/media/projects/encontro-com-deus.webp',
  },
  {
    project: find('BCI-ON1'),
    text: 'O BCI-ON1 é um sistema de automação desenvolvido para simplificar e automatizar processos de licitação no portal Servopa. O sistema realiza login automático, extrai protocolos do Todoist, envia lances e notifica clientes via WhatsApp nos dias 8 e 16 de cada mês.',
    image: '/media/projects/bci-on1.webp',
  },
];
