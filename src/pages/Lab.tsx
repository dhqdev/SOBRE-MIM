import { useEffect, useState } from 'react';
import GitHubPanel from '@/components/lab/GitHubPanel';
import Terminal from '@/components/lab/Terminal';
import VisitorWall from '@/components/lab/VisitorWall';
import { usePage } from '@/hooks/usePage';
import { fetchPushes, onNewPush, type VisitorPush } from '@/lib/guestbook';
import { PAGES } from '@/lib/seo';

/** Laboratório: o terminal, o mural e os gráficos do GitHub, que antes ficavam na página inicial. */
const Lab = () => {
  // null = mural desligado (a API responde 503 sem o banco) ou ainda carregando.
  const [pushes, setPushes] = useState<VisitorPush[] | null>(null);
  usePage(PAGES.lab);

  useEffect(() => {
    let cancelled = false;
    fetchPushes()
      .then((result) => !cancelled && setPushes(result))
      .catch(() => {
        // Sem mural, o terminal deixa de oferecer o git push e o resto segue normal.
      });
    const stop = onNewPush((push) =>
      setPushes((current) => [push, ...(current ?? []).filter((item) => item.id !== push.id)]),
    );
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  return (
    <div className="wrap pt-8 desk:pt-10">
      <h1 className="text-[clamp(42px,6.1vw,88px)] font-semibold leading-[1.02] tracking-[-0.045em]">Laboratório</h1>
      <p className="mt-5 max-w-[640px] text-pretty text-[clamp(18px,1.5vw,21px)] text-muted-foreground">
        O lado de quem programa: um terminal para brincar, o mapa do meu código e os commits mais recentes.
      </p>

      <div id="terminal" className="mt-10">
        <Terminal wallOpen={pushes !== null} />
      </div>
      {pushes && <VisitorWall pushes={pushes} />}
      <GitHubPanel />
    </div>
  );
};

export default Lab;
