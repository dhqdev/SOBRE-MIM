import WorldPicture from './WorldPicture';

/** O sítio parado, escurecido, enquanto o mundo 3D carrega. É a mesma paisagem que se abre na página inicial. */
const WorldVeil = ({ gone = false }: { gone?: boolean }) => (
  <div
    className={`absolute inset-0 grid place-items-center overflow-hidden bg-[#0f0a1e] transition-[opacity,visibility] duration-700 ${
      gone ? 'invisible opacity-0' : ''
    }`}
  >
    <WorldPicture className="absolute inset-0 h-full w-full object-cover object-[60%_50%]" />
    <div className="absolute inset-0 bg-[#0f0a1e]/60" />
    <p className="relative animate-pulse text-base font-medium text-white">Abrindo a porteira do sítio…</p>
  </div>
);

export default WorldVeil;
