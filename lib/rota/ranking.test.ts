import { describe, expect, it } from "vitest";
import { notaBayesiana, ranquear } from "./ranking";
import { custo, ordemDeVisita } from "./ordem";

const c = (id: string, rating: number, total: number, aberto = true) => ({ id, rating, total, aberto });

describe("ranking", () => {
  it("bayesiana: 4,7 com 600 vence 4,9 com 8", () => {
    const r = ranquear([c("poucas", 4.9, 8), c("muitas", 4.7, 600), c("media", 4.2, 120)], { modo: "melhores", minAvaliacoes: 0, soAbertos: true });
    expect(r[0].id).toBe("muitas");
    expect(notaBayesiana(4.9, 8, 4.5)).toBeLessThan(notaBayesiana(4.7, 600, 4.5));
  });
  it("a melhorar: nota baixa primeiro, empate desfeito por mais avaliações", () => {
    const r = ranquear([c("a", 3.6, 40), c("b", 3.6, 200), c("c", 4.8, 300)], { modo: "melhorar", minAvaliacoes: 10, soAbertos: true });
    expect(r.map((x) => x.id)).toEqual(["b", "a", "c"]);
    expect(r[0].posicaoNota).toBe(1);
  });
  it("filtra pouca avaliação, fechado e sem nota; corta em 10", () => {
    const muitos = Array.from({ length: 15 }, (_, i) => c(`x${i}`, 4, 50));
    const r = ranquear([...muitos, c("pouca", 5, 2), c("fechado", 3, 90, false), { id: "sem", rating: null, total: 0 }], {
      modo: "melhorar",
      minAvaliacoes: 10,
      soAbertos: true,
    });
    expect(r).toHaveLength(10);
    expect(r.find((x) => ["pouca", "fechado", "sem"].includes(x.id))).toBeUndefined();
  });
});

describe("ordem de visita", () => {
  it("visita em linha sem voltar e não fica pior que a ordem dada", () => {
    const origem = { lat: 0, lng: 0 };
    const pts = [0.004, 0.001, 0.003, 0.002].map((d) => ({ lat: 0, lng: d }));
    const ordem = ordemDeVisita(origem, pts);
    expect(ordem.map((i) => pts[i].lng)).toEqual([0.001, 0.002, 0.003, 0.004]);
    expect(custo(origem, pts, ordem)).toBeLessThanOrEqual(custo(origem, pts, [0, 1, 2, 3]));
  });
});
