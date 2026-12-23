import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Signature from './Signature';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { WHATSAPP_URL } from '@/lib/contact';
import { PAGES } from '@/lib/seo';
import { EMAIL, LINKS } from '@/lib/site';

/**
 * O contato, com o sítio de cenário: dia no tema claro, noite no escuro. É só
 * uma imagem; o 3D carrega quando a pessoa entra.
 */
const Contact = () => {
  const imageRef = useRef<HTMLImageElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const calm = usePrefersReducedMotion();

  // O cenário sobe um pouquinho mais devagar que a página ao entrar na tela.
  useEffect(() => {
    const footer = footerRef.current;
    const image = imageRef.current;
    if (!footer || !image || calm) return;
    const update = () => {
      const top = footer.getBoundingClientRect().top / window.innerHeight;
      image.style.transform = `translateY(${Math.min(1, Math.max(0, top)) * -5}%)`;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      image.style.transform = '';
    };
  }, [calm]);

  return (
    <footer
      id="contato"
      ref={footerRef}
      // Sem overflow-anchor, o navegador não prende a rolagem aqui quando algo carrega acima.
      className="relative mt-20 h-[760px] overflow-hidden bg-horizon [overflow-anchor:none] desk:mt-32 desk:h-[min(56.25vw,940px)] desk:min-h-[720px]"
    >
      <picture>
        <source srcSet="/media/sitio/noite.webp" media="(prefers-color-scheme: dark)" />
        <img
          ref={imageRef}
          src="/media/sitio/dia.webp"
          alt="O sítio em 3D do portfólio, com rio, celeiro, carrossel e roda-gigante"
          width={1920}
          height={1080}
          loading="lazy"
          decoding="async"
          className="absolute -bottom-[6%] left-0 h-[106%] w-full max-w-none object-cover object-[62%_100%]"
        />
      </picture>

      <div className="wrap relative flex flex-col items-start justify-between gap-9 pt-14 desk:flex-row desk:gap-10 desk:pt-[88px]">
        <div>
          <h2 className="text-[clamp(42px,5vw,72px)] font-semibold leading-[1.02] tracking-[-0.045em]">
            Vamos conversar?
          </h2>
          <div className="mt-[26px] flex flex-wrap items-center gap-x-8 gap-y-3 desk:mt-8">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn">
              Falar no WhatsApp
            </a>
            <span className="flex gap-8">
              <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer" className="link-line">
                LinkedIn
              </a>
              <a href={LINKS.github} target="_blank" rel="noopener noreferrer" className="link-line">
                GitHub
              </a>
              <a href={`mailto:${EMAIL}`} className="link-line">
                E-mail
              </a>
            </span>
          </div>
        </div>
        <Signature className="mt-1 w-[250px] shrink-0 desk:w-[340px]" />
      </div>

      <Link
        to={PAGES.world.path}
        className="absolute bottom-10 left-1/2 inline-flex min-h-[52px] -translate-x-1/2 items-center whitespace-nowrap rounded-full bg-white px-[26px] font-medium text-[#141218]"
      >
        Entrar no sítio 3D
      </Link>
    </footer>
  );
};

export default Contact;
