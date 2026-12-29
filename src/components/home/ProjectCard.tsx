import Reveal from '@/components/Reveal';
import { COVER_SIZE, TOY_SIZE, coverOf, projectAnchor, toyOf, type Project } from '@/lib/projects';

/** O boneco do projeto. A imagem aparece primeiro; o canvas entra por cima quando o 3D chega (useCrew). */
export const Toy = ({ slug, className = '' }: { slug: string; className?: string }) => (
  <span className={`toy ${className}`} aria-hidden="true">
    <canvas data-toy={slug} />
    <img src={toyOf(slug)} alt="" width={TOY_SIZE} height={TOY_SIZE} loading="lazy" decoding="async" />
  </span>
);

interface ProjectCardProps {
  project: Project;
  /** Cartão maior, dos projetos em destaque. */
  large?: boolean;
  className?: string;
}

/** Um projeto: a tela dele em um aparelho 3D, o boneco saindo do cartão e uma frase. */
const ProjectCard = ({ project, large, className = '' }: ProjectCardProps) => (
  <Reveal
    as="article"
    id={projectAnchor(project.slug)}
    className={`scene group ${className}`}
    style={{ '--hue': project.hue } as React.CSSProperties}
  >
    <div data-tilt={large ? 4 : 5} className="tilt h-full">
      <div className="tile" />
      <div className={`tilt relative flex h-full flex-col ${large ? 'px-6 pt-7 desk:px-9 desk:pt-9' : 'px-6 pt-6'}`}>
        <h3
          className={`font-semibold leading-[1.1] tracking-[-0.03em] ${large ? 'text-[30px] desk:text-[34px]' : 'text-[24px]'}`}
        >
          <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            // O clique vale no cartão inteiro.
            className="after:absolute after:inset-0 after:z-10 after:rounded-[32px] after:content-['']"
          >
            {project.name}
          </a>
        </h3>
        <p className={`mt-1.5 text-pretty leading-snug text-muted-foreground ${large ? 'max-w-[17em] text-[18px]' : 'max-w-[13em] text-[16.5px]'}`}>
          {project.summary}
        </p>
        <img
          src={coverOf(project.slug)}
          alt={project.alt}
          {...COVER_SIZE}
          loading="lazy"
          decoding="async"
          className={`device mt-auto w-full ${large ? 'pb-2 pt-5' : 'pb-1 pt-5'}`}
        />
        <Toy slug={project.slug} className={`toy-corner ${large ? 'desk:-top-12 desk:w-[204px]' : 'desk:-top-8 desk:w-[136px]'}`} />
      </div>
    </div>
  </Reveal>
);

export default ProjectCard;
