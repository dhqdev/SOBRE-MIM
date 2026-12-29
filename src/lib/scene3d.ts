/** Falso quando a pessoa pede menos movimento ou economia de dados no aparelho. */
export const wantsMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** Vale a pena ligar o 3D? */
export const canRun3D = () => {
  if (!wantsMotion()) return false;
  const probe = document.createElement('canvas').getContext('webgl2');
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!probe;
};
