import david from '@/assets/david.webp';
import { WHATSAPP_URL } from '@/lib/contact';
import { CV_FILENAME, CV_URL } from '@/lib/site';
import Stage from './Stage';
import WorldWindow from './WorldWindow';

const HEADLINE = 'Crio sistemas de gestão e agentes de IA.';

/** Abertura: quem é, o que faz, a entrada do mundo 3D e a cena com os bonecos. No computador a cena ocupa a faixa inteira, atrás do texto. */
const Hero = () => (
  <section id="inicio" className="hero">
    <Stage />
    <div className="wrap hero-text">
      <div className="appear flex items-center gap-3.5 text-base leading-snug text-muted-foreground">
        <img src={david} alt="Foto de David Fernandes" width={52} height={52} className="h-[52px] w-[52px] rounded-full" />
        <p>
          <b className="font-semibold text-foreground">David Fernandes</b>
          <br />
          Engenheiro de software
        </p>
      </div>

      <h1 className="mt-5 max-w-[11.5em] text-balance text-[clamp(40px,min(5.1vw,9.5svh),74px)] font-semibold leading-[1.02] tracking-[-0.045em] desk:mt-7 desk:max-w-[8.2em]">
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

      <WorldWindow />

      <div className="appear mt-5 flex flex-wrap items-center gap-x-7 gap-y-3 desk:mt-6">
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn">
          Falar no WhatsApp
        </a>
        <a href={CV_URL} download={CV_FILENAME} className="link-line">
          Currículo
        </a>
      </div>
    </div>
  </section>
);

export default Hero;
