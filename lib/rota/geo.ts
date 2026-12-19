/** Contas de mapa usadas na rota: distância, polilinha e proximidade. */

export type Ponto = { lat: number; lng: number };

const R = 6_371_000;
const rad = (x: number) => (x * Math.PI) / 180;

/** Distância em metros entre dois pontos (fórmula de Haversine). */
export function distanciaM(a: Ponto, b: Ponto): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Comprimento de uma linha em metros. */
export function comprimentoM(linha: Ponto[]): number {
  let total = 0;
  for (let i = 1; i < linha.length; i++) total += distanciaM(linha[i - 1], linha[i]);
  return total;
}

/** Distância em metros de um ponto até um trecho (aproximação plana, boa para poucos km). */
function distanciaAoTrecho(p: Ponto, a: Ponto, b: Ponto): number {
  const kx = Math.cos(rad(p.lat)) * 111_320;
  const ky = 110_540;
  const ax = (a.lng - p.lng) * kx;
  const ay = (a.lat - p.lat) * ky;
  const bx = (b.lng - p.lng) * kx;
  const by = (b.lat - p.lat) * ky;
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/** Menor distância em metros de um ponto até a linha da rota. */
export function distanciaAteLinha(p: Ponto, linha: Ponto[]): number {
  if (!linha.length) return Infinity;
  if (linha.length === 1) return distanciaM(p, linha[0]);
  let min = Infinity;
  for (let i = 1; i < linha.length; i++) min = Math.min(min, distanciaAoTrecho(p, linha[i - 1], linha[i]));
  return min;
}

/** Decodifica polilinha no formato do Google/OSRM (precisão 5). */
export function decodificarPolilinha(texto: string, precisao = 5): Ponto[] {
  const fator = 10 ** precisao;
  const pontos: Ponto[] = [];
  let i = 0;
  let lat = 0;
  let lng = 0;
  const ler = () => {
    let resultado = 0;
    let shift = 0;
    let b: number;
    do {
      b = texto.charCodeAt(i++) - 63;
      resultado |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20 && i < texto.length + 1);
    return resultado & 1 ? ~(resultado >> 1) : resultado >> 1;
  };
  while (i < texto.length) {
    lat += ler();
    lng += ler();
    pontos.push({ lat: lat / fator, lng: lng / fator });
  }
  return pontos;
}

/** "320 m" ou "2,4 km". */
export function formatarDistancia(m: number): string {
  if (m < 950) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km`;
}

/** "4 min" ou "1 h 12 min". */
export function formatarDuracao(s: number): string {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

/** Velocidade média de cada modo, em m/s, para estimar tempo sem chamar o servidor. */
export const VELOCIDADE = { pe: 1.3, carro: 8.3 } as const;
