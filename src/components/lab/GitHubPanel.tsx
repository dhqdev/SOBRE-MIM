import { useEffect, useRef, useState } from 'react';
import ArrowOut from '@/components/ArrowOut';
import RepoGraph from './RepoGraph';
import {
  GITHUB_URL,
  LANGUAGE_COLORS,
  LEVEL_COLORS,
  fetchGitHubData,
  timeAgo,
  type Contributions,
  type GitHubData,
} from '@/lib/github';

const REPOS_SHOWN = 6;

const ContributionGraph = ({ contributions }: { contributions: Contributions }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // No celular o gráfico não cabe: rola sozinho até as semanas mais recentes.
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, []);

  // Agrupa os dias em colunas de semana (domingo a sábado), como no GitHub.
  const weeks: Array<Array<(typeof contributions.days)[number] | null>> = [];
  const firstWeekday = contributions.days.length ? new Date(`${contributions.days[0].date}T12:00:00`).getDay() : 0;
  let week: Array<(typeof contributions.days)[number] | null> = Array(firstWeekday).fill(null);
  for (const day of contributions.days) {
    week.push(day);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) weeks.push(week);

  return (
    <figure>
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-base">
        <span className="font-medium">
          {contributions.total.toLocaleString('pt-BR')} contribuições no último ano
        </span>
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          menos
          {LEVEL_COLORS.map((color) => (
            <span key={color} className="h-[10px] w-[10px] rounded-[2px]" style={{ background: color }} />
          ))}
          mais
        </span>
      </figcaption>
      <div ref={scrollRef} className="overflow-x-auto pb-2 [scrollbar-width:thin]">
        <div
          className="grid w-max grid-flow-col grid-rows-7 gap-[3px] md:w-full md:[grid-auto-columns:minmax(0,1fr)]"
          role="img"
          aria-label={`${contributions.total} contribuições no último ano`}
        >
          {weeks.flatMap((days, w) =>
            Array.from({ length: 7 }, (_, d) => {
              const day = days[d];
              return (
                <span
                  key={`${w}-${d}`}
                  title={day ? `${day.count} contribuições em ${day.date.split('-').reverse().join('/')}` : undefined}
                  className="h-[10px] w-[10px] rounded-[2px] md:aspect-square md:h-auto md:w-full"
                  style={{ background: day ? LEVEL_COLORS[day.level] : 'transparent' }}
                />
              );
            }),
          )}
        </div>
      </div>
    </figure>
  );
};

const Skeleton = ({ className = '' }: { className?: string }) => (
  <div className={`animate-pulse rounded-2xl border bg-card ${className}`} />
);

/** Contribuições, mapa do código, repositórios e commits, direto da API do GitHub. */
const GitHubPanel = () => {
  const [data, setData] = useState<GitHubData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    fetchGitHubData()
      .then((result) => !cancelled && setData(result))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <section id="github" aria-labelledby="titulo-github" className="pt-20 desk:pt-28">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="titulo-github" className="section-title">
          No GitHub
        </h2>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="link-line">
          Abrir meu perfil
        </a>
      </div>

      {failed && (
        <div className="rounded-2xl border bg-card p-8">
          <p className="text-muted-foreground">Não consegui carregar os dados do GitHub agora.</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="link-line mt-2">
            Tentar de novo
          </button>
        </div>
      )}

      {!data && !failed && (
        <div className="space-y-6" aria-busy="true" aria-label="Carregando dados do GitHub">
          <Skeleton className="h-44" />
          <Skeleton className="h-[440px]" />
        </div>
      )}

      {data && (
        <div className="space-y-12">
          {data.contributions && data.contributions.days.length > 0 && (
            <ContributionGraph contributions={data.contributions} />
          )}

          <RepoGraph data={data} />

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <h3 className="text-base font-medium">Outros repositórios</h3>
              <ul className="mt-3 list-none p-0">
                {data.repos.slice(0, REPOS_SHOWN).map((repo) => (
                  <li key={repo.name}>
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group grid grid-cols-[1fr_auto] items-center gap-x-4 border-t py-3.5"
                    >
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-baseline gap-x-3">
                          <b className="break-all text-[17px] font-semibold">{repo.name}</b>
                          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                            {repo.language && (
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full"
                                style={{ background: LANGUAGE_COLORS[repo.language] ?? 'hsl(var(--accent))' }}
                              />
                            )}
                            {[repo.language, timeAgo(repo.pushedAt)].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        {repo.description && (
                          <span className="mt-0.5 line-clamp-2 text-base text-muted-foreground">{repo.description}</span>
                        )}
                      </span>
                      <ArrowOut className="text-muted-foreground transition duration-300 ease-suave group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-base font-medium">Commits recentes</h3>
              {data.commits.length === 0 ? (
                <p className="mt-3 text-base text-muted-foreground">Nenhum commit público recente.</p>
              ) : (
                <ul className="mt-3 list-none p-0">
                  {data.commits.map((commit) => (
                    <li key={commit.url}>
                      <a href={commit.url} target="_blank" rel="noopener noreferrer" className="group block border-t py-3.5">
                        <span className="line-clamp-2 text-base transition-colors group-hover:text-accent">
                          {commit.message}
                        </span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">
                          {commit.repo} · {timeAgo(commit.date)}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default GitHubPanel;
