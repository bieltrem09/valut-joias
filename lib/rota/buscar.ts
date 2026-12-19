/**
 * Busca de comércios perto de uma posição, sem chave paga: a mesma busca que o Google Maps
 * faz ao abrir "pizzaria" num ponto do mapa. Devolve só quem está dentro do raio.
 */
import { fichaDoLugar, lugaresDaPagina } from "@/lib/ficha-google";
import { distanciaM } from "./geo";
import { zoomDoRaio } from "./nichos";
import { ranquear } from "./ranking";
import type { Busca, Estabelecimento, ResultadoBusca } from "./tipos";

/** "Aberto · Fecha às 23:00" → aberto e o texto depois do ponto. */
export function lerHorario(bruto: string): { aberto: boolean | null; horario: string | null } {
  const status =
    bruto.match(/"((?:Aberto|Fechado|Fecha|Abre)[^"]*·[^"]*)"/)?.[1] ?? bruto.match(/"(Aberto 24 horas)"/)?.[1] ?? null;
  if (!status) return { aberto: null, horario: null };
  const [antes, depois] = status.split("·").map((s) => s.trim());
  const aberto = /^aberto/i.test(antes) || /^fecha em breve/i.test(antes);
  return { aberto, horario: depois || (aberto ? antes : null) };
}

export function estabelecimentoDoLugar(p: unknown[]): Estabelecimento | null {
  const ponto = Array.isArray(p[9]) ? (p[9] as unknown[]) : [];
  const lat = ponto[2];
  const lng = ponto[3];
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  const f = fichaDoLugar(p);
  const bruto = JSON.stringify(p);
  const telefone = Array.isArray(p[178]) && Array.isArray((p[178] as unknown[])[0]) ? ((p[178] as unknown[][])[0][0] as string) : f.telefone;
  const id = typeof p[78] === "string" ? (p[78] as string) : (f.placeId ?? f.chave);
  return {
    id,
    nome: f.nome,
    lat,
    lng,
    categoria: f.categoria,
    endereco: f.endereco,
    rating: f.rating,
    total: f.totalAvaliacoes,
    telefone: typeof telefone === "string" ? telefone : null,
    fotoUrl: f.fotoUrl,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(f.nome)}&query_place_id=${id}`,
    ...lerHorario(bruto),
  };
}

export async function buscarEstabelecimentos(b: Busca): Promise<ResultadoBusca> {
  const { lat, lng } = b.posicao;
  const pagina = `https://www.google.com/maps/search/${encodeURIComponent(b.nicho)}/@${lat},${lng},${zoomDoRaio(b.raio)}z?hl=pt-BR&gl=br`;
  const vistos = new Set<string>();
  const brutos = await lugaresDaPagina(pagina);
  const lidos = brutos
    .map(estabelecimentoDoLugar)
    .filter((e): e is Estabelecimento => !!e && !vistos.has(e.id) && !!vistos.add(e.id));
  // Google não devolveu nada (bloqueio momentâneo ou página mudou): é falha, não "nada por aqui".
  if (!brutos.length) throw new Error("google vazio");
  const perto = lidos.filter((e) => distanciaM(b.posicao, e) <= b.raio);
  console.info(`[rota] busca "${b.nicho}" raio ${b.raio}: ${brutos.length} do Google, ${lidos.length} com posição, ${perto.length} no raio`);
  const estabelecimentos = ranquear(perto, { modo: b.modo, minAvaliacoes: b.minAvaliacoes, soAbertos: b.soAbertos, limite: 10 });
  return { estabelecimentos, encontrados: perto.length, demo: false };
}
