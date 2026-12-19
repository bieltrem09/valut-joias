/**
 * Quem entra na rota. O ranking decide quem entra; a ordem de visita é outra conta (ordem.ts).
 * "Mais bem avaliados": nota bayesiana, para 4,9 com 8 avaliações não vencer 4,7 com 600.
 * "Mais a melhorar": nota mais baixa primeiro; no empate, mais avaliações (negócio ativo com problema real).
 */

export type ModoNota = "melhores" | "melhorar";

export type Candidato = { id: string; rating: number | null; total: number | null; aberto?: boolean | null };

export const M_BAYES = 30;

export function notaBayesiana(rating: number, total: number, media: number, m = M_BAYES): number {
  return (total / (total + m)) * rating + (m / (total + m)) * media;
}

export function ranquear<T extends Candidato>(
  candidatos: T[],
  o: { modo: ModoNota; minAvaliacoes: number; soAbertos: boolean; limite?: number },
): (T & { posicaoNota: number })[] {
  const validos = candidatos.filter(
    (c) => c.rating != null && (c.total ?? 0) >= o.minAvaliacoes && (!o.soAbertos || c.aberto !== false),
  );
  const media = validos.length ? validos.reduce((s, c) => s + (c.rating ?? 0), 0) / validos.length : 0;
  const ordenados = [...validos].sort((a, b) =>
    o.modo === "melhores"
      ? notaBayesiana(b.rating!, b.total ?? 0, media) - notaBayesiana(a.rating!, a.total ?? 0, media)
      : a.rating! - b.rating! || (b.total ?? 0) - (a.total ?? 0),
  );
  return ordenados.slice(0, o.limite ?? 10).map((c, i) => ({ ...c, posicaoNota: i + 1 }));
}
