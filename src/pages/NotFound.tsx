import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { usePage } from '@/hooks/usePage';
import { PAGES } from '@/lib/seo';

const NotFound = () => {
  const { pathname } = useLocation();
  // O HTML desta página serve para qualquer endereço errado, então o endereço só entra depois.
  const [address, setAddress] = useState('');
  usePage(PAGES.notFound);
  useEffect(() => setAddress(pathname), [pathname]);

  return (
    <main className="wrap flex min-h-screen flex-col items-start justify-center py-16 text-lg">
      <p className="text-[23px] font-semibold tracking-[-0.04em]">
        david<span className="text-accent">.</span>
      </p>
      <h1 className="mt-8 text-[clamp(42px,6.1vw,88px)] font-semibold leading-[1.02] tracking-[-0.045em]">
        Essa página não existe.
      </h1>
      <p className="mt-5 max-w-[600px] text-pretty text-muted-foreground">
        O endereço <span className="break-all font-mono text-base text-foreground">{address || 'digitado'}</span>{' '}
        pode ter mudado ou ter sido escrito errado.
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3">
        <Link to={PAGES.home.path} className="btn">
          Ir para o início
        </Link>
        <Link to={PAGES.world.path} className="link-line">
          Passear no sítio 3D
        </Link>
      </div>
    </main>
  );
};

export default NotFound;
