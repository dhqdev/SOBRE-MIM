import { timeAgo } from '@/lib/github';
import type { VisitorPush } from '@/lib/guestbook';

/** Mural com os recados que os visitantes mandam pelo "git push" do terminal. */
const VisitorWall = ({ pushes }: { pushes: VisitorPush[] }) => (
  <section id="mural" aria-labelledby="titulo-mural" className="mt-10">
    <h2 id="titulo-mural" className="text-base font-medium">
      Mural do git push <span className="text-muted-foreground">· {pushes.length} recados</span>
    </h2>

    {pushes.length === 0 ? (
      <p className="mt-3 rounded-2xl border bg-card p-6 text-base text-muted-foreground">
        Ninguém deu push ainda. Aperte <span className="font-mono text-accent">git push</span> no terminal e seja
        o primeiro.
      </p>
    ) : (
      <ul className="mt-3 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {pushes.map((push) => (
          <li key={push.id} className="rounded-2xl border bg-card p-5">
            <p className="font-mono text-xs text-muted-foreground">
              <span className="text-accent">{push.id}</span> · {timeAgo(push.date)}
            </p>
            <p className="mt-3 break-words text-base">{push.message}</p>
            <p className="mt-2 break-words text-sm text-muted-foreground">{push.name}</p>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default VisitorWall;
