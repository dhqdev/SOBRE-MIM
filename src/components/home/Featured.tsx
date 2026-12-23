import { useState } from 'react';
import Reveal from '@/components/Reveal';
import { featuredProjects, type FeaturedProject, type Shot, type Tint } from '@/lib/projects';

/** Escritas por extenso para o Tailwind encontrar as classes. */
const TINT: Record<Tint, string> = {
  laranja: 'bg-tint-laranja',
  lilas: 'bg-tint-lilas',
  verde: 'bg-tint-verde',
  azul: 'bg-tint-azul',
  // Fundo escuro nos dois temas, então o texto também não muda.
  noite: 'bg-tint-noite text-[#F4F2F7]',
};

const EDGE = 'shadow-[0_0_0_1px_rgb(20_18_24/0.08)]';

const ProjectLink = ({ project, cover }: { project: FeaturedProject; cover?: boolean }) => (
  <a
    href={project.link}
    target="_blank"
    rel="noopener noreferrer"
    // `cover` estende o clique para o cartão inteiro.
    className={cover ? 'after:absolute after:inset-0 after:content-[""]' : ''}
  >
    {project.name}
  </a>
);

const Picture = ({ shot, eager, ...rest }: { shot: Shot; eager?: boolean } & React.ImgHTMLAttributes<HTMLImageElement>) => (
  <picture>
    {shot.dark && <source srcSet={shot.dark} media="(prefers-color-scheme: dark)" />}
    <img
      src={shot.src}
      alt={shot.alt}
      width={shot.width}
      height={shot.height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      {...rest}
    />
  </picture>
);

/** O primeiro projeto, na largura toda, com uma aba para cada tela do sistema. */
const LeadProject = ({ project }: { project: FeaturedProject }) => {
  const [pressed, setPressed] = useState(0);
  // A tela só troca depois que a imagem chega; até lá fica a anterior.
  const [shown, setShown] = useState(0);
  const [loaded, setLoaded] = useState<number[]>([0]);
  // As outras telas só são baixadas quando a pessoa se aproxima das abas.
  const [wanted, setWanted] = useState(false);

  const select = (index: number) => {
    setWanted(true);
    setPressed(index);
    if (loaded.includes(index)) setShown(index);
  };

  const onLoad = (index: number) => {
    setLoaded((items) => (items.includes(index) ? items : [...items, index]));
    if (index === pressed) setShown(index);
  };

  return (
    <article className={`appear relative overflow-hidden rounded-[28px] pl-6 pt-7 desk:px-10 desk:pt-9 ${TINT[project.tint]}`}>
      <div className="grid gap-[18px] pr-6 desk:flex desk:items-end desk:justify-between desk:gap-10 desk:pr-0">
        <div>
          <h2 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] desk:text-4xl">
            <ProjectLink project={project} />
          </h2>
          <p className="mt-2.5 max-w-[620px] text-pretty text-[17.5px] leading-[1.55] text-muted-foreground desk:text-[19px]">
            {project.summary}
          </p>
        </div>

        <div
          role="group"
          aria-label={`Telas do ${project.name}`}
          onPointerEnter={() => setWanted(true)}
          onFocus={() => setWanted(true)}
          className="-ml-3.5 -mr-6 flex shrink-0 gap-1 overflow-x-auto [scrollbar-width:none] desk:mx-0 [&::-webkit-scrollbar]:hidden"
        >
          {project.shots.map((shot, index) => (
            <button
              key={shot.label}
              type="button"
              aria-pressed={index === pressed}
              onClick={() => select(index)}
              className="min-h-[44px] shrink-0 rounded-full px-3.5 text-base font-medium text-muted-foreground transition-colors aria-pressed:bg-background aria-pressed:text-foreground desk:px-4"
            >
              {shot.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`relative mt-5 aspect-[1/1.02] overflow-hidden rounded-tl-[14px] sm:aspect-[1120/640] desk:mt-7 desk:rounded-t-2xl ${EDGE}`}
      >
        {project.shots.map((shot, index) =>
          index === 0 || wanted ? (
            <div
              key={shot.label}
              aria-hidden={index !== shown}
              className={`absolute inset-0 transition-opacity duration-300 ${index === shown ? 'opacity-100' : 'opacity-0'}`}
            >
              <Picture
                shot={shot}
                eager
                onLoad={() => onLoad(index)}
                className="h-auto w-[max(620px,100%)] max-w-none desk:w-full"
              />
            </div>
          ) : null,
        )}
      </div>
    </article>
  );
};

const ProjectCard = ({ project }: { project: FeaturedProject }) => {
  const [shot] = project.shots;
  const muted = project.tint === 'noite' ? 'text-[#B4B0C2]' : 'text-muted-foreground';

  return (
    <Reveal
      as="article"
      className={`relative h-[470px] overflow-hidden rounded-[28px] pl-6 pt-7 desk:h-[540px] desk:pl-9 desk:pt-9 ${TINT[project.tint]}`}
    >
      <h2 className="text-[27px] font-semibold leading-[1.15] tracking-[-0.03em]">
        <ProjectLink project={project} cover />
      </h2>
      <p className={`mt-2 max-w-[440px] text-pretty pr-6 text-[17.5px] leading-normal ${muted}`}>{project.summary}</p>

      {project.iconOnly ? (
        <div className="absolute inset-x-0 bottom-0 top-[200px] grid place-content-center desk:top-[212px]">
          <Picture shot={shot} className="h-auto w-[148px]" />
        </div>
      ) : (
        <Picture
          shot={shot}
          className={`absolute left-6 top-[200px] h-auto w-[var(--shot-mobile)] max-w-none rounded-tl-[14px] desk:left-9 desk:top-[212px] desk:w-[var(--shot)] ${EDGE}`}
          style={
            {
              '--shot': `${project.shotWidth ?? 760}px`,
              '--shot-mobile': `${project.shotWidth ?? 600}px`,
            } as React.CSSProperties
          }
        />
      )}
    </Reveal>
  );
};

const [lead, ...cards] = featuredProjects;

const Featured = () => (
  <section id="projetos" aria-label="Projetos" className="wrap grid gap-4 desk:gap-6">
    <LeadProject project={lead} />
    <div className="grid gap-4 desk:grid-cols-2 desk:gap-6">
      {cards.map((project) => (
        <ProjectCard key={project.name} project={project} />
      ))}
    </div>
  </section>
);

export default Featured;
