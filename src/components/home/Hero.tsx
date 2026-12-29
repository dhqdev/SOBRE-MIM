import david from '@/assets/david.webp';
import { WHATSAPP_URL } from '@/lib/contact';
import { CV_FILENAME, CV_URL } from '@/lib/site';
import Headline from './Headline';
import Stage from './Stage';
import WorldWindow from './WorldWindow';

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

      <Headline className="mt-5 desk:mt-7" />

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
