/**
 * Chat ao vivo (Chatwoot). Antes ele carregava em toda página, até no sítio 3D;
 * agora só é baixado quando alguém pede (Ctrl K, "Abrir o chat").
 */
const BASE_URL = 'https://app.tekvosoft.com';
const WEBSITE_TOKEN = 'Bp9hj9g8FfmYPnKRMtfoskiC';
const TIMEOUT_MS = 8000;

declare global {
  interface Window {
    chatwootSDK?: { run: (options: { websiteToken: string; baseUrl: string }) => void };
    $chatwoot?: { toggle: (state?: 'open' | 'close') => void };
  }
}

let loading: Promise<void> | null = null;

const load = () =>
  new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(() => reject(new Error('o chat não respondeu')), TIMEOUT_MS);
    window.addEventListener(
      'chatwoot:ready',
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    script.src = `${BASE_URL}/packs/js/sdk.js`;
    script.async = true;
    script.onload = () => window.chatwootSDK?.run({ websiteToken: WEBSITE_TOKEN, baseUrl: BASE_URL });
    script.onerror = () => {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error('o chat não carregou'));
    };
    document.head.appendChild(script);
  });

/** Baixa o chat na primeira vez e abre a conversa. Falha se o servidor não responder. */
export const openChat = async () => {
  loading ??= load().catch((error) => {
    loading = null;
    throw error;
  });
  await loading;
  window.$chatwoot?.toggle('open');
};
