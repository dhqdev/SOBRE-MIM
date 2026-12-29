/** A paisagem do sítio: dia no tema claro, noite no escuro. */
const WorldPicture = ({ className }: { className: string }) => (
  <picture>
    <source srcSet="/media/sitio/noite.webp" media="(prefers-color-scheme: dark)" />
    <img src="/media/sitio/dia.webp" alt="" width={1920} height={1080} decoding="async" className={className} />
  </picture>
);

export default WorldPicture;
