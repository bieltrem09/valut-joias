/**
 * Ordem de visita quando o roteador externo não responde: vizinho mais próximo + 2-opt.
 * Com 10 paradas isso fica a poucos por cento da ordem ótima e roda em microssegundos.
 */
import { distanciaM, type Ponto } from "./geo";

/** Índices das paradas na ordem de visita, saindo da origem. */
export function ordemDeVisita(origem: Ponto, paradas: Ponto[], voltar = false): number[] {
  const n = paradas.length;
  if (n <= 1) return paradas.map((_, i) => i);
  const resta = new Set(paradas.map((_, i) => i));
  const ordem: number[] = [];
  let atual = origem;
  while (resta.size) {
    let melhor = -1;
    let dMelhor = Infinity;
    for (const i of resta) {
      const d = distanciaM(atual, paradas[i]);
      if (d < dMelhor) [melhor, dMelhor] = [i, d];
    }
    ordem.push(melhor);
    resta.delete(melhor);
    atual = paradas[melhor];
  }
  return doisOpt(origem, paradas, ordem, voltar);
}

export function custo(origem: Ponto, paradas: Ponto[], ordem: number[], voltar = false): number {
  let total = 0;
  let atual = origem;
  for (const i of ordem) {
    total += distanciaM(atual, paradas[i]);
    atual = paradas[i];
  }
  return voltar ? total + distanciaM(atual, origem) : total;
}

function doisOpt(origem: Ponto, paradas: Ponto[], ordem: number[], voltar: boolean): number[] {
  let melhor = ordem;
  let cMelhor = custo(origem, paradas, melhor, voltar);
  let melhorou = true;
  while (melhorou) {
    melhorou = false;
    for (let i = 0; i < melhor.length - 1; i++) {
      for (let k = i + 1; k < melhor.length; k++) {
        const nova = [...melhor.slice(0, i), ...melhor.slice(i, k + 1).reverse(), ...melhor.slice(k + 1)];
        const c = custo(origem, paradas, nova, voltar);
        if (c + 0.01 < cMelhor) [melhor, cMelhor, melhorou] = [nova, c, true];
      }
    }
  }
  return melhor;
}
