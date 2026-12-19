/**
 * Trajeto e ordem de visita pelas ruas, com o OSRM (roteador aberto do OpenStreetMap, sem chave).
 * O serviço "trip" resolve a melhor ordem; se ele não responder, a ordem sai de ordem.ts
 * e o trajeto vira linha reta com tempo estimado.
 */
import { decodificarPolilinha, distanciaM, VELOCIDADE, type Ponto } from "./geo";
import { ordemDeVisita } from "./ordem";
import type { PedidoRota, RotaCalculada } from "./tipos";

const SERVIDOR = {
  pe: { base: "https://routing.openstreetmap.de/routed-foot", perfil: "foot" },
  carro: { base: "https://router.project-osrm.org", perfil: "driving" },
} as const;

type Perna = { distance: number; duration: number };
type RespostaTrip = { code: string; trips?: { legs: Perna[]; geometry: string; distance: number; duration: number }[]; waypoints?: { waypoint_index: number }[] };
type RespostaRota = { code: string; routes?: { legs: Perna[]; geometry: string; distance: number; duration: number }[] };

const coords = (pts: Ponto[]) => pts.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");

async function pedir<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "User-Agent": "basik7-painel (rota de visitas)" }, cache: "no-store", signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`roteador ${res.status}`);
  return (await res.json()) as T;
}

/** A pé, o OSRM público às vezes estima devagar demais; o tempo segue a velocidade média de caminhada. */
function duracao(p: Perna, transporte: PedidoRota["transporte"]) {
  return transporte === "pe" ? p.distance / VELOCIDADE.pe : p.duration;
}

export async function calcularRota(p: PedidoRota): Promise<RotaCalculada> {
  const s = SERVIDOR[p.transporte];
  try {
    if (!p.manterOrdem && p.paradas.length > 1) {
      const pts = [p.origem, ...p.paradas];
      const r = await pedir<RespostaTrip>(
        `${s.base}/trip/v1/${s.perfil}/${coords(pts)}?source=first${p.voltar ? "" : "&destination=any&roundtrip=false"}&overview=full&geometries=polyline`,
      );
      const trip = r.trips?.[0];
      if (r.code !== "Ok" || !trip || !r.waypoints) throw new Error("sem rota");
      // waypoint_index = posição de cada ponto pedido na viagem (0 = origem).
      const ordem = r.waypoints
        .slice(1)
        .map((w, i) => ({ i, pos: w.waypoint_index }))
        .sort((a, b) => a.pos - b.pos)
        .map((x) => x.i);
      const legs = trip.legs.slice(0, p.paradas.length);
      const trechos = legs.map((l) => ({ distanciaM: l.distance, duracaoS: duracao(l, p.transporte) }));
      return {
        ordem,
        linha: decodificarPolilinha(trip.geometry),
        trechos,
        distanciaM: trechos.reduce((t, x) => t + x.distanciaM, 0),
        duracaoS: trechos.reduce((t, x) => t + x.duracaoS, 0),
        fonte: "osrm",
      };
    }
    const r = await pedir<RespostaRota>(`${s.base}/route/v1/${s.perfil}/${coords([p.origem, ...p.paradas])}?overview=full&geometries=polyline`);
    const rota = r.routes?.[0];
    if (r.code !== "Ok" || !rota) throw new Error("sem rota");
    const trechos = rota.legs.map((l) => ({ distanciaM: l.distance, duracaoS: duracao(l, p.transporte) }));
    return {
      ordem: p.paradas.map((_, i) => i),
      linha: decodificarPolilinha(rota.geometry),
      trechos,
      distanciaM: trechos.reduce((t, x) => t + x.distanciaM, 0),
      duracaoS: trechos.reduce((t, x) => t + x.duracaoS, 0),
      fonte: "osrm",
    };
  } catch (e) {
    console.error("[rota] roteador indisponível, usando estimativa:", e instanceof Error ? e.message : e);
    return rotaEmLinhaReta(p);
  }
}

/** Sem roteador: ordem por vizinho mais próximo + 2-opt; distâncias em linha reta x1,3 (as ruas não são retas). */
export function rotaEmLinhaReta(p: PedidoRota): RotaCalculada {
  const ordem = p.manterOrdem ? p.paradas.map((_, i) => i) : ordemDeVisita(p.origem, p.paradas, p.voltar);
  const linha = [p.origem, ...ordem.map((i) => p.paradas[i])];
  const trechos = linha.slice(1).map((pt, i) => {
    const d = distanciaM(linha[i], pt) * 1.3;
    return { distanciaM: d, duracaoS: d / VELOCIDADE[p.transporte] };
  });
  return {
    ordem,
    linha,
    trechos,
    distanciaM: trechos.reduce((t, x) => t + x.distanciaM, 0),
    duracaoS: trechos.reduce((t, x) => t + x.duracaoS, 0),
    fonte: "reta",
  };
}
