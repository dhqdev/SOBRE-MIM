import { Link } from 'react-router-dom';
import ArrowOut from '@/components/ArrowOut';
import Reveal from '@/components/Reveal';
import { moreProjects } from '@/lib/projects';
import { PAGES } from '@/lib/seo';

/** Uma linha por projeto, com link para o código ou para o site. */
const MoreProjects = () => (
  <section aria-labelledby="titulo-mais" className="wrap two-columns">
    <div>
      <h2 id="titulo-mais" className="section-title">
        Mais projetos
      </h2>
      <p className="aside">
        O terminal e os gráficos do GitHub ficam no{' '}
        <Link to={PAGES.lab.path} className="font-medium text-foreground underline underline-offset-4">
          Laboratório
        </Link>
        .
      </p>
    </div>

    <ul className="list-none p-0">
      {moreProjects.map((project) => (
        <Reveal as="li" key={project.name}>
          <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            className="group grid min-h-[68px] grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 border-t py-4 desk:grid-cols-[184px_1fr_auto] desk:gap-6 desk:py-3"
          >
            <b className="font-semibold transition-transform duration-300 ease-suave group-hover:translate-x-1.5">
              {project.name}
            </b>
            <span className="col-start-1 row-start-2 text-[17px] leading-[1.45] text-muted-foreground desk:col-start-2 desk:row-start-1">
              {project.summary}
            </span>
            <ArrowOut className="col-start-2 row-span-2 row-start-1 text-muted-foreground transition duration-300 ease-suave group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent desk:col-start-3 desk:row-span-1" />
          </a>
        </Reveal>
      ))}
    </ul>
  </section>
);

export default MoreProjects;
