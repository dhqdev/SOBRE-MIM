import { useState } from 'react';
import Reveal from '@/components/Reveal';
import { COVER_SIZE, leadScreens, projectAnchor, type Project } from '@/lib/projects';
import { Toy } from './ProjectCard';

/** O primeiro projeto, na largura toda: o computador troca de tela conforme a aba. */
const LeadProject = ({ project }: { project: Project }) => {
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
    <Reveal
      as="article"
      id={projectAnchor(project.slug)}
      className="scene group"
      style={{ '--hue': project.hue } as React.CSSProperties}
    >
      <div data-tilt="2.5" className="tilt">
        <div className="tile" />
        <div className="tilt relative grid px-6 pt-7 desk:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] desk:items-center desk:gap-4 desk:py-8 desk:pl-11 desk:pr-6">
          <div className="desk:self-start desk:pt-7">
            <h3 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] desk:text-[52px]">
              <a
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                className="after:absolute after:inset-0 after:z-10 after:rounded-[32px] after:content-['']"
              >
                {project.name}
              </a>
            </h3>
            <p className="mt-2 max-w-[15em] text-pretty text-[18px] leading-snug text-muted-foreground desk:mt-3 desk:text-[20px]">
              {project.summary}
            </p>
            <div
              role="group"
              aria-label={`Telas do ${project.name}`}
              onPointerEnter={() => setWanted(true)}
              onFocus={() => setWanted(true)}
              className="relative z-20 -mx-2.5 mt-5 flex [transform:translateZ(2px)] flex-wrap desk:-ml-1 desk:mr-0 desk:mt-7 desk:gap-1.5"
            >
              {leadScreens.map((screen, index) => (
                <button
                  key={screen.label}
                  type="button"
                  aria-pressed={index === pressed}
                  onClick={() => select(index)}
                  className="pill"
                >
                  {screen.label}
                </button>
              ))}
            </div>
          </div>

          <div className="device relative mt-2 desk:mt-0">
            {leadScreens.map((screen, index) =>
              index === 0 || wanted ? (
                <img
                  key={screen.label}
                  src={screen.image}
                  alt={screen.alt}
                  {...COVER_SIZE}
                  aria-hidden={index !== shown}
                  loading={index === 0 ? 'lazy' : 'eager'}
                  decoding="async"
                  onLoad={() => onLoad(index)}
                  className={`w-full transition-opacity duration-300 ${index === 0 ? '' : 'absolute inset-0'} ${
                    index === shown ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              ) : null,
            )}
          </div>
          <Toy slug={project.slug} className="toy-corner desk:-bottom-9 desk:left-[calc(38%-290px)] desk:right-auto desk:top-auto desk:w-[240px]" />
        </div>
      </div>
    </Reveal>
  );
};

export default LeadProject;
