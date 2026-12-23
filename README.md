# Portfólio de David Fernandes

Site pessoal com meus projetos, minha trajetória e um jeito direto de falar comigo.

**https://sobre-mim-nine-gold.vercel.app**

## Páginas

| Endereço       | O que tem                                                            |
| -------------- | -------------------------------------------------------------------- |
| `/`            | Apresentação, projetos, trajetória e contato                         |
| `/laboratorio` | Terminal, mural de recados, mapa do código e commits recentes         |
| `/sitio`       | O portfólio em 3D                                                    |

## Stack

| Camada    | Ferramentas                                            |
| --------- | ------------------------------------------------------ |
| Build     | Vite 5 e TypeScript                                    |
| Interface | React 18, React Router e Tailwind CSS                  |
| 3D        | three.js (só em `/sitio`)                              |
| Servidor  | Funções da Vercel em `api/`, com Upstash Redis opcional |
| Deploy    | Vercel                                                 |

## Rodando localmente

```bash
npm install
npm run dev      # http://localhost:8080
```

Outros comandos:

```bash
npm run build    # site pronto em dist/
npm run preview  # serve o build local
npm run lint     # ESLint
```

No `npm run dev` as funções de `api/` não rodam: o mapa do GitHub busca os dados
direto do GitHub e o mural fica escondido.

## Como o build funciona

`npm run build` faz três coisas:

1. gera o site normal com o Vite;
2. gera uma versão do código que roda no Node (`src/entry-server.tsx`);
3. usa essa versão para escrever o HTML pronto de cada página (`scripts/prerender.mjs`).

Assim o texto aparece antes do JavaScript, e quem busca ou compartilha o link
recebe o título e a descrição certos. Um endereço que não existe mostra
`404.html` com o código 404.

## Estrutura

```
api/                 # funções da Vercel: GitHub, mural e ranking do jogo
scripts/prerender.mjs
src/
├── components/
│   ├── home/        # Hero, Featured, MoreProjects, Trajectory
│   ├── lab/         # Terminal, VisitorWall, GitHubPanel, RepoGraph
│   ├── Header       # menu do topo
│   ├── Contact      # contato e entrada do sítio 3D
│   ├── CommandPalette   # Ctrl K ou "/"
│   └── ExperiencesPanel # painel dos eventos
├── hooks/
├── lib/             # conteúdo e regras, sem visual
├── pages/           # Index, Lab, World e NotFound
└── world/           # o sítio 3D
```

## Onde editar o conteúdo

| O que                                    | Arquivo                               |
| ---------------------------------------- | ------------------------------------- |
| Projetos da página inicial               | `src/lib/projects.ts`                 |
| Brinquedos do parque no sítio 3D         | `src/world/rides.ts`                  |
| Trajetória                               | `src/lib/milestones.ts`               |
| Texto de abertura                        | `src/components/home/Hero.tsx`        |
| Eventos                                  | `src/components/ExperiencesPanel.tsx` |
| WhatsApp, e-mail e redes                 | `src/lib/site.ts`                     |
| Título e descrição de cada página        | `src/lib/seo.ts`                      |
| Repositórios escondidos ou em destaque   | `src/lib/github.ts` e `api/github.ts` |
| Cores e tamanhos                         | `src/index.css` (variáveis no topo)   |
| Currículo em PDF                         | `public/CV-David.pdf`                 |
| Imagem que aparece ao compartilhar       | `public/media/og-card.png`            |

As cores seguem o tema claro ou escuro do aparelho. O sítio 3D é sempre escuro.

## Ligando o mural e o ranking

O mural de recados e o ranking do jogo precisam de um banco Upstash Redis. Na
Vercel, conecte um em **Storage** e faça um novo deploy. Sem ele, o site funciona
normalmente e o botão `git push` não aparece.

## Trocando para um domínio próprio

1. Adicione o domínio em **Settings → Domains**, na Vercel.
2. Troque o endereço em `src/lib/seo.ts`, `index.html`, `public/sitemap.xml`,
   `public/robots.txt` e neste README.
3. Atualize o link do site no currículo (`public/CV-David.pdf`).

## Imagens e vídeos novos

Entram em `public/media/`. Antes de enviar:

```bash
# imagem em WebP, até 1280px de largura
ffmpeg -i entrada.png -vf "scale='min(1280,iw)':-2" -c:v libwebp -quality 82 saida.webp

# vídeo em 720p, 30 quadros por segundo
ffmpeg -i entrada.mp4 -vf "scale=1280:-2,fps=30" -c:v libx264 -crf 30 \
  -pix_fmt yuv420p -movflags +faststart -an saida.mp4
```
