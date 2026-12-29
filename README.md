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
| 3D        | three.js na abertura e em `/sitio`; imagens feitas no Blender |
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
scripts/filma-sitio.mjs   # o filme do sítio na janela da abertura
scripts/fotografa-abertura.mjs   # as fotos da abertura, que aparecem antes do 3D, e o cartão de compartilhamento
scripts/3d/          # modelos em 3D (Blender) e as telas dos projetos
src/
├── components/
│   ├── home/        # Hero, Headline, WorldWindow (entrada do sítio 3D), Stage, Projects, Trajectory
│   ├── lab/         # Terminal, VisitorWall, GitHubPanel, RepoGraph
│   ├── Header       # menu do topo
│   ├── Contact      # contato, no fim das páginas
│   ├── CommandPalette   # Ctrl K ou "/"
│   └── ExperiencesPanel # painel dos eventos
├── hooks/
├── lib/             # conteúdo e regras, sem visual
├── pages/           # Index, Lab, World e NotFound
├── stage/           # a cena 3D da abertura
└── world/           # o sítio 3D
```

## Onde editar o conteúdo

| O que                                    | Arquivo                               |
| ---------------------------------------- | ------------------------------------- |
| Projetos da página inicial               | `src/lib/projects.ts`                 |
| Bonecos da abertura e onde eles ficam    | `src/stage/cast.ts`                   |
| Brinquedos do parque no sítio 3D         | `src/world/rides.ts`                  |
| Trajetória                               | `src/lib/milestones.ts`               |
| Título da abertura                       | `src/components/home/Headline.tsx`    |
| Resto do texto de abertura               | `src/components/home/Hero.tsx`        |
| Eventos                                  | `src/components/ExperiencesPanel.tsx` |
| WhatsApp, e-mail e redes                 | `src/lib/site.ts`                     |
| Título e descrição de cada página        | `src/lib/seo.ts`                      |
| Repositórios escondidos ou em destaque   | `src/lib/github.ts` e `api/github.ts` |
| Cores e tamanhos                         | `src/index.css` (variáveis no topo)   |
| Currículo em PDF                         | `public/CV-David.pdf`                 |
| Imagem que aparece ao compartilhar       | `public/media/og-card.jpg`            |

As cores seguem o tema claro ou escuro do aparelho. O sítio 3D é sempre escuro.

## O sítio 3D por dentro

Tudo fica em `src/world/`. O mundo é montado aos poucos (`createWorld` em `engine.ts`),
para a tela de espera não congelar.

| O que                                       | Arquivo                   |
| ------------------------------------------- | ------------------------- |
| Forma do terreno, riacho e lagos            | `terrain.ts`              |
| Desenho do chão, das estradas e da serra    | `field.ts`                |
| Grama em volta da câmera                    | `grass.ts`                |
| Espécies de árvore e arbusto                | `forest.ts`               |
| Água                                        | `water.ts`                |
| Acabamento de madeira, telha, pedra e reboco | `surface.ts`              |
| Céu, sol, nuvens e hora do dia              | `sky.ts`                  |
| Degraus de qualidade para aparelho fraco    | `quality.ts`              |

O sítio mede os quadros por segundo e, se estiver lento, desce um degrau de qualidade
sozinho. O degrau fica guardado no navegador (`sitio:qualidade`). Em desenvolvimento,
`window.__sitio` tem atalhos para testar: `teleport(x, z)`, `holdQuality(degrau)` e `stats()`.

## A janela do sítio 3D

O botão "Entrar no meu mundo", na abertura, mostra um filme curto do próprio sítio
(`public/media/sitio/`). Quando o sítio mudar de cara, filme de novo com o site
aberto em `npm run dev` (precisa do ffmpeg e do Playwright):

```bash
node scripts/filma-sitio.mjs http://localhost:8080
```

## Imagens em 3D

O David, os bonecos dos projetos, os aparelhos com as telas e os objetos da
trajetória são modelados por código, em `scripts/3d/`, e gravados prontos em
`public/media/3d/`. As partes que se mexem (olhos, cabeça, rabo, braço) são marcadas
com `part(...)` em `toys.py`, e o gesto de cada boneco está em `src/stage/puppet.ts`.
O site não precisa do Blender para nada; ele só entra quando uma imagem muda:

```bash
pip install bpy pillow numpy   # Python 3.13
cd scripts/3d

# trocar a tela de um projeto: coloque a nova em telas/ e refaça o aparelho
python devices.py "$PWD/telas" /tmp/telas 1160 16 comandou
python pack.py telas /tmp/telas

# refazer um boneco (toys.py) ou um objeto da trajetória (steps.py)
python toys_render.py /tmp/bonecos 760 72 comandou && python pack.py bonecos /tmp/bonecos
python steps.py /tmp/trajetoria 480 40 servidor && python pack.py trajetoria /tmp/trajetoria

# refazer o David ou os bonecos em 3D (o comando do gltf-transform está em export_glb.py)
python export_glb.py /tmp david        # sem o nome, refaz os dois arquivos
python david_render.py /tmp/rosto.png 620 700 14 rosto   # só para ver o rosto de perto

# depois, com o site aberto em npm run dev, tire de novo as fotos da abertura
cd ../.. && node scripts/fotografa-abertura.mjs http://localhost:8080
```

Para um projeto novo: inclua em `src/lib/projects.ts`, faça o boneco em `toys.py`,
o aparelho em `devices.py` e rode os comandos acima com o `slug` dele.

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
