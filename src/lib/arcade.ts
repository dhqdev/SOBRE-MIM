/**
 * Cliente da função /api/flappy (ranking do jogo). Ela usa o mesmo Redis do
 * mural; sem ele, responde 503 e o jogo esconde o ranking.
 */

export interface FlappyScore {
  name: string;
  score: number;
}

/** Quantos canos é preciso passar para entrar no ranking (igual à API). */
export const FLAPPY_MIN_SCORE = 10;
export const FLAPPY_NAME_MAX = 16;

const readJson = async <T>(response: Response) => (await response.json().catch(() => ({}))) as T;

export const fetchRanking = async (): Promise<FlappyScore[]> => {
  const response = await fetch('/api/flappy', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`ranking respondeu ${response.status}`);
  return (await readJson<{ scores?: FlappyScore[] }>(response)).scores ?? [];
};

export const sendScore = async (name: string, score: number) => {
  const response = await fetch('/api/flappy', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name, score }),
  });
  const body = await readJson<{ scores?: FlappyScore[]; rank?: number | null; error?: string }>(response);
  if (!response.ok || !body.scores) throw new Error(body.error ?? 'não deu para salvar agora');
  return { scores: body.scores, rank: body.rank ?? null };
};
