"use client";

import * as React from "react";
import { toast } from "sonner";
import { distanciaAteLinha, distanciaM, VELOCIDADE, type Ponto } from "@/lib/rota/geo";
import type { ModoNota } from "@/lib/rota/ranking";
import type { Parada, ResultadoBusca, RotaCalculada, Trecho } from "@/lib/rota/tipos";

export type Filtros = {
  nicho: string;
  modo: ModoNota;
  raio: number;
  minAvaliacoes: number;
  soAbertos: boolean;
  transporte: "pe" | "carro";
  voltar: boolean;
};

export const FILTROS_PADRAO: Filtros = {
  nicho: "Pizzaria",
  modo: "melhorar",
  raio: 1000,
  minAvaliacoes: 10,
  soAbertos: true,
  transporte: "pe",
  voltar: false,
};

export type ParadaRota = Parada & { trecho: Trecho | null };

type Rota = {
  paradas: ParadaRota[];
  linha: Ponto[];
  fonte: RotaCalculada["fonte"];
  demo: boolean;
  encontrados: number;
  visitadas: string[];
  puladas: string[];
  /** O dono arrastou a ordem: recálculos mantêm a ordem dele. */
  ordemManual: boolean;
};

export type StatusRota = "idle" | "buscando" | "calculando" | "pronto" | "vazio" | "erro";

const CHAVE = "rota-v1";
const CHEGOU_M = 40;
const PASSANDO_M = 80;
const FORA_M = 150;

const ler = (): { filtros: Filtros; rota: Rota | null } | null => {
  try {
    const v = localStorage.getItem(CHAVE);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};
const gravar = (v: unknown) => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(v));
  } catch {}
};

async function postar<T>(url: string, corpo: unknown, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo), signal });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { erro?: string }).erro ?? "Não deu para montar a rota agora.");
  return json as T;
}

export function useRota(posicao: Ponto | null) {
  const [filtros, setFiltros] = React.useState<Filtros>(FILTROS_PADRAO);
  const [rota, setRota] = React.useState<Rota | null>(null);
  const [status, setStatus] = React.useState<StatusRota>("idle");
  const [erro, setErro] = React.useState<string | null>(null);
  const [chegouEm, setChegouEm] = React.useState<string | null>(null);
  const emVoo = React.useRef<AbortController | null>(null);

  // Volta de onde parou (recarregou a aba no meio da rua).
  React.useEffect(() => {
    const salvo = ler();
    if (salvo?.filtros) setFiltros({ ...FILTROS_PADRAO, ...salvo.filtros });
    if (salvo?.rota) {
      setRota(salvo.rota);
      setStatus("pronto");
    }
  }, []);
  React.useEffect(() => gravar({ filtros, rota }), [filtros, rota]);

  const feitas = React.useMemo(() => new Set([...(rota?.visitadas ?? []), ...(rota?.puladas ?? [])]), [rota]);
  const proxima = rota?.paradas.find((p) => !feitas.has(p.id)) ?? null;

  /** Calcula a ordem e o trajeto das paradas que faltam, saindo de `origem`. */
  const tracar = React.useCallback(
    async (origem: Ponto, base: Rota, manterOrdem: boolean, signal: AbortSignal): Promise<Rota> => {
      const feitasBase = new Set([...base.visitadas, ...base.puladas]);
      const prontas = base.paradas.filter((p) => feitasBase.has(p.id));
      const faltam = base.paradas.filter((p) => !feitasBase.has(p.id));
      if (!faltam.length) return base;
      const r = await postar<RotaCalculada>(
        "/api/rota/calcular",
        { origem, paradas: faltam.map(({ lat, lng }) => ({ lat, lng })), transporte: filtros.transporte, voltar: filtros.voltar, manterOrdem },
        signal,
      );
      const ordenadas = r.ordem.map((i, k) => ({ ...faltam[i], trecho: r.trechos[k] ?? null }));
      return { ...base, paradas: [...prontas, ...ordenadas], linha: r.linha, fonte: r.fonte };
    },
    [filtros.transporte, filtros.voltar],
  );

  const montar = React.useCallback(
    async (origem: Ponto, demo = false) => {
      emVoo.current?.abort();
      const ctrl = new AbortController();
      emVoo.current = ctrl;
      setErro(null);
      setStatus("buscando");
      setChegouEm(null);
      try {
        const busca = await postar<ResultadoBusca>(
          "/api/rota/buscar",
          { nicho: filtros.nicho, posicao: origem, raio: filtros.raio, modo: filtros.modo, minAvaliacoes: filtros.minAvaliacoes, soAbertos: filtros.soAbertos, demo },
          ctrl.signal,
        );
        if (!busca.estabelecimentos.length) {
          setRota(null);
          setStatus("vazio");
          return;
        }
        setStatus("calculando");
        const base: Rota = {
          paradas: busca.estabelecimentos.map((e) => ({ ...e, trecho: null })),
          linha: [],
          fonte: "reta",
          demo: busca.demo,
          encontrados: busca.encontrados,
          visitadas: [],
          puladas: [],
          ordemManual: false,
        };
        setRota(await tracar(origem, base, false, ctrl.signal));
        setStatus("pronto");
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setErro((e as Error).message);
        setStatus(rota ? "pronto" : "erro");
        toast.error((e as Error).message, { action: { label: "Tentar de novo", onClick: () => montar(origem, demo) } });
      }
    },
    [filtros, tracar, rota],
  );

  const recalcular = React.useCallback(
    async (origem: Ponto, base: Rota, manterOrdem: boolean) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      emVoo.current?.abort();
      const ctrl = new AbortController();
      emVoo.current = ctrl;
      try {
        const nova = await tracar(origem, base, manterOrdem, ctrl.signal);
        setRota(nova);
      } catch (e) {
        if ((e as Error).name !== "AbortError") console.warn("[rota] recálculo falhou", e);
      }
    },
    [tracar],
  );

  // Saiu mais de 150 m do trajeto: recalcula (com 4 s de espera, para o GPS não disparar à toa).
  const longe = !!(posicao && rota && rota.linha.length > 1 && proxima && distanciaAteLinha(posicao, rota.linha) > FORA_M);
  React.useEffect(() => {
    if (!longe || !posicao || !rota) return;
    const t = window.setTimeout(() => recalcular(posicao, rota, rota.ordemManual), 4000);
    return () => window.clearTimeout(t);
    // Só reage à virada de "dentro" para "fora" da rota, não a cada leitura do GPS.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [longe]);

  // Chegou na próxima parada.
  const pertoDaProxima = !!(posicao && proxima && distanciaM(posicao, proxima) < CHEGOU_M);
  React.useEffect(() => {
    if (!pertoDaProxima || !proxima || chegouEm === proxima.id) return;
    setChegouEm(proxima.id);
    toast.success(`Você chegou na ${proxima.nome}.`, { description: "Boa venda." });
    try {
      navigator.vibrate?.(30);
    } catch {}
  }, [pertoDaProxima, proxima, chegouEm]);

  const passando = React.useMemo(() => {
    if (!posicao || !rota) return new Set<string>();
    return new Set(rota.paradas.filter((p) => p.id !== proxima?.id && !feitas.has(p.id) && distanciaM(posicao, p) < PASSANDO_M).map((p) => p.id));
  }, [posicao, rota, proxima, feitas]);

  // Quanto falta, calculado aqui mesmo (sem servidor) a cada leitura do GPS.
  const faltam = React.useMemo(() => {
    if (!rota || !proxima) return { distanciaM: 0, duracaoS: 0, ateProximaM: 0 };
    const restantes = rota.paradas.filter((p) => !feitas.has(p.id));
    const ateProximaM = posicao ? distanciaM(posicao, proxima) * 1.3 : (proxima.trecho?.distanciaM ?? 0);
    const depois = restantes.slice(1).reduce((s, p) => s + (p.trecho?.distanciaM ?? 0), 0);
    const total = ateProximaM + depois;
    return { distanciaM: total, duracaoS: total / VELOCIDADE[filtros.transporte], ateProximaM };
  }, [rota, proxima, posicao, feitas, filtros.transporte]);

  const atualizar = (f: (r: Rota) => Rota) => setRota((r) => (r ? f(r) : r));

  return {
    filtros,
    setFiltros,
    rota,
    status,
    erro,
    proxima,
    chegouEm,
    passando,
    faltam,
    feitas,
    montar,
    marcarVisitada: (id: string) => atualizar((r) => ({ ...r, visitadas: [...new Set([...r.visitadas, id])], puladas: r.puladas.filter((x) => x !== id) })),
    pular: (id: string) => {
      if (!rota) return;
      const nova = { ...rota, puladas: [...new Set([...rota.puladas, id])] };
      setRota(nova);
      if (posicao) recalcular(posicao, nova, nova.ordemManual);
    },
    reordenar: (ids: string[]) => {
      if (!rota) return;
      const porId = new Map(rota.paradas.map((p) => [p.id, p]));
      const nova = { ...rota, paradas: ids.map((id) => porId.get(id)!).filter(Boolean), ordemManual: true };
      setRota(nova);
      if (posicao) recalcular(posicao, nova, true);
    },
    reotimizar: () => {
      if (!rota || !posicao) return;
      const nova = { ...rota, ordemManual: false };
      setRota(nova);
      recalcular(posicao, nova, false);
    },
    nova: () => {
      emVoo.current?.abort();
      setRota(null);
      setStatus("idle");
      setChegouEm(null);
    },
  };
}
