/** Proporção da paisagem do sítio e o ponto dela que fica à vista em telas estreitas (object-position do WorldVeil). */
const RATIO = 16 / 9;
const FOCUS_X = 0.6;
const EASE = 'cubic-bezier(0.62, 0, 0.2, 1)';
const DURATION = 950;

/** Adianta o download do mundo; chamado de novo, não baixa outra vez. */
export const fetchWorld = () => import('@/pages/World').catch(() => undefined);

/**
 * Abre a janela do sítio até ela cobrir a tela e então chama `enter`, que troca
 * de página. A paisagem parte do mesmo tamanho e lugar que tem na janela, e a
 * tela de espera do mundo (WorldVeil) mostra a mesma imagem: não há corte.
 */
export const diveIntoWorld = async (view: HTMLElement, enter: () => void) => {
  const world = fetchWorld();
  const image = view.querySelector('img');
  const from = view.getBoundingClientRect();
  const land = (image ?? view).getBoundingClientRect();
  const width = window.innerWidth;
  const height = window.innerHeight;

  const fullWidth = Math.max(width, height * RATIO);
  const fullHeight = fullWidth / RATIO;
  const left = (width - fullWidth) * FOCUS_X;
  const top = (height - fullHeight) / 2;

  const cover = document.createElement('div');
  cover.className = 'dive';
  const picture = document.createElement('img');
  picture.alt = '';
  picture.src = image?.currentSrc || '/media/sitio/dia.webp';
  Object.assign(picture.style, { left: `${left}px`, top: `${top}px`, width: `${fullWidth}px`, height: `${fullHeight}px` });
  const shade = document.createElement('span');
  cover.append(picture, shade);
  document.body.append(cover);

  const timing: KeyframeAnimationOptions = { duration: DURATION, easing: EASE, fill: 'both' };
  const inset = `inset(${from.top}px ${width - from.right}px ${height - from.bottom}px ${from.left}px round ${getComputedStyle(view).borderRadius})`;
  const opening = cover.animate({ clipPath: [inset, 'inset(0px 0px 0px 0px round 0px)'] }, timing);
  picture.animate(
    {
      transform: [
        `translate(${land.left - left}px, ${land.top - top}px) scale(${land.width / fullWidth})`,
        'translate(0px, 0px) scale(1)',
      ],
    },
    timing,
  );
  cover.animate({ opacity: [0, 1] }, { duration: 180 });
  shade.animate({ opacity: [0, 0, 1] }, { duration: DURATION, fill: 'both' });

  await Promise.all([opening.finished, world]);
  enter();
  // Só sai quando a página do mundo já desenhou a mesma paisagem por baixo.
  requestAnimationFrame(() => requestAnimationFrame(() => cover.remove()));
};
