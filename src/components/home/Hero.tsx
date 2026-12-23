import david from '@/assets/david.webp';
import { WHATSAPP_URL } from '@/lib/contact';
import { CV_FILENAME, CV_URL } from '@/lib/site';

const HEADLINE = 'Desenvolvo sistemas de gestão e agentes de IA.';

/** Abertura: quem é, o que faz, um botão e o currículo. Cabe sem rolar, também no celular. */
const Hero = () => (
  <section id="inicio" className="wrap pb-12 pt-8 desk:pb-14 desk:pt-10">
    <div className="appear flex items-center gap-3.5 text-base leading-snug text-muted-foreground desk:gap-[18px] desk:text-[17px]">
      <img
        src={david}
        alt="Foto de David Fernandes"
        width={64}
        height={64}
        className="h-[52px] w-[52px] rounded-full desk:h-16 desk:w-16"
      />
      <p>
        <b className="font-semibold text-foreground">David Fernandes</b>
        <br />
        Engenheiro de software em Campinas
      </p>
    </div>

    <h1 className="mt-6 max-w-[1060px] text-balance text-[clamp(42px,6.1vw,88px)] font-semibold leading-[1.02] tracking-[-0.045em] desk:mt-7">
      {HEADLINE.split(' ').map((word, index) => (
        <span key={index}>
          {index > 0 && ' '}
          {/* A folga embaixo é para o corte não comer o ç, o g e o p. */}
          <span className="word-rise -mb-[0.16em] -ml-[0.05em] -mt-[0.04em] inline-block overflow-hidden pb-[0.16em] pl-[0.05em] pr-[0.05em] pt-[0.04em] align-top [margin-right:-0.05em]">
            <span className="inline-block" style={{ '--i': index } as React.CSSProperties}>
              {word}
            </span>
          </span>
        </span>
      ))}
    </h1>

    <p className="appear mt-5 max-w-[800px] text-pretty text-[clamp(18px,1.5vw,21px)] text-muted-foreground desk:mt-[22px]">
      Na GRV Software, lidero o módulo financeiro de um ERP. Por conta própria, criei um sistema completo
      para restaurantes e um assistente pessoal no WhatsApp.
    </p>

    <div className="appear mt-[26px] flex flex-wrap items-center gap-x-8 gap-y-3 desk:mt-7">
      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn">
        Falar no WhatsApp
      </a>
      <a href={CV_URL} download={CV_FILENAME} className="link-line">
        Currículo em PDF
      </a>
    </div>
  </section>
);

export default Hero;
