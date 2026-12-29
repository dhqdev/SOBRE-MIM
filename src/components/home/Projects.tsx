import { Link } from 'react-router-dom';
import { useCrew } from '@/hooks/useCrew';
import { useTilt } from '@/hooks/useTilt';
import { featuredProjects, moreProjects } from '@/lib/projects';
import { PAGES } from '@/lib/seo';
import LeadProject from './LeadProject';
import ProjectCard from './ProjectCard';

const [lead, ...featured] = featuredProjects;

/** Os cartões dos outros projetos: dois por linha no começo e no fim, três no meio. */
const SPAN = ['desk:col-span-3', 'desk:col-span-3', ...Array(6).fill('desk:col-span-2'), 'desk:col-span-3', 'desk:col-span-3'];

const Projects = () => {
  const ref = useTilt<HTMLElement>();
  useCrew(ref);

  return (
    <section id="projetos" ref={ref} aria-labelledby="titulo-projetos" className="wrap pt-10 desk:pt-16">
      <h2 id="titulo-projetos" className="big-title">
        Projetos
      </h2>
      <div className="mt-12 grid gap-9 desk:mt-14 desk:gap-x-7 desk:gap-y-14">
        <LeadProject project={lead} />
        <div className="grid gap-9 desk:grid-cols-2 desk:gap-x-7 desk:gap-y-14">
          {featured.map((project) => (
            <ProjectCard key={project.slug} project={project} large />
          ))}
        </div>
      </div>

      <div className="mt-24 flex flex-wrap items-end justify-between gap-x-8 gap-y-1 desk:mt-36">
        <h2 id="outros" className="big-title">
          Outros projetos
        </h2>
        <Link to={PAGES.lab.path} className="link-line text-[17px]">
          Ver o laboratório
        </Link>
      </div>
      <div className="mt-12 grid gap-9 sm:grid-cols-2 sm:gap-x-5 desk:mt-14 desk:grid-cols-6 desk:gap-x-6 desk:gap-y-14">
        {moreProjects.map((project, index) => (
          <ProjectCard key={project.slug} project={project} className={SPAN[index]} large={SPAN[index]?.endsWith('3')} />
        ))}
      </div>
    </section>
  );
};

export default Projects;
