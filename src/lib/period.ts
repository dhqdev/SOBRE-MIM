/** O período do dia de quem visita, para o terminal cumprimentar na hora certa. */

export type Period = 'madrugada' | 'manha' | 'tarde' | 'noite';

export const periodOf = (date = new Date()): Period => {
  const hour = date.getHours();
  if (hour < 5) return 'madrugada';
  if (hour < 12) return 'manha';
  if (hour < 18) return 'tarde';
  return 'noite';
};

export const GREETINGS: Record<Period, { text: string; emoji: string }> = {
  madrugada: { text: 'boa madrugada, coruja', emoji: '🦉' },
  manha: { text: 'bom dia', emoji: '☀️' },
  tarde: { text: 'boa tarde', emoji: '🌤️' },
  noite: { text: 'boa noite', emoji: '🌙' },
};
