import Signature from './Signature';
import { WHATSAPP_URL } from '@/lib/contact';
import { EMAIL, LINKS } from '@/lib/site';

/** O contato, que fecha todas as páginas. */
const Contact = () => (
  <footer id="contato" className="wrap mt-24 flex flex-col items-start justify-between gap-10 pb-16 desk:mt-36 desk:flex-row desk:items-end desk:pb-24">
    <div>
      <h2 className="text-[clamp(42px,5vw,72px)] font-semibold leading-[1.02] tracking-[-0.045em]">Vamos conversar?</h2>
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
    <Signature className="w-[250px] shrink-0 desk:w-[340px]" />
  </footer>
);

export default Contact;
