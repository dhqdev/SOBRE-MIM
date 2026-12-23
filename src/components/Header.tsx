import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PAGES } from '@/lib/seo';

const NAV = [
  { id: 'projetos', label: 'Projetos', to: '/#projetos' },
  { id: 'trajetoria', label: 'Trajetória', to: '/#trajetoria' },
  // O contato fecha todas as páginas, então este link não sai de onde a pessoa está.
  { id: 'contato', label: 'Contato', to: '#contato' },
];

/** Barra do topo. O ponto roxo desliza até a seção em que a pessoa está e some no começo da página. */
const Header = () => {
  const { pathname } = useLocation();
  const linksRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const [active, setActive] = useState(-1);
  const [x, setX] = useState(0);

  useEffect(() => {
    const update = () => {
      const middle = window.innerHeight * 0.45;
      let current = -1;
      NAV.forEach(({ id }, index) => {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= middle) current = index;
      });
      // No fim da página vale o contato, mesmo que ele não chegue ao meio da tela.
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
        current = NAV.length - 1;
      }
      setActive(current);
      const link = linksRef.current[current];
      if (link) setX(link.offsetLeft + link.offsetWidth / 2);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 bg-background">
      <div className="wrap flex h-[60px] items-center justify-between desk:h-[72px]">
        <Link
          to={PAGES.home.path}
          aria-label="david, início"
          className="text-[23px] font-semibold tracking-[-0.04em]"
        >
          david<span className="text-accent">.</span>
        </Link>

        <nav
          aria-label="Seções"
          className="relative flex gap-5 text-base text-muted-foreground desk:gap-9 desk:text-[17px]"
        >
          {NAV.map((item, index) => (
            <Link
              key={item.id}
              to={item.to}
              ref={(element) => {
                linksRef.current[index] = element;
              }}
              aria-current={index === active ? 'true' : undefined}
              className="py-3 transition-colors duration-300 hover:text-foreground aria-[current]:text-foreground"
            >
              {item.label}
            </Link>
          ))}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -left-[3px] bottom-[3px] h-1.5 w-1.5 rounded-full bg-accent transition duration-500 ease-suave ${
              active < 0 ? 'opacity-0' : 'opacity-100'
            }`}
            style={{ transform: `translateX(${x}px)` }}
          />
        </nav>
      </div>
    </header>
  );
};

export default Header;
