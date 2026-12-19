import { acharLugares } from "@/lib/ficha-google";

/** Sonda temporária: confere de onde a Vercel consegue buscar lugares e rotas. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q") ?? "pizzaria";
  const ll = sp.get("ll") ?? "-22.5645,-47.4013";
  const out: Record<string, unknown> = {};
  const H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36", "Accept-Language": "pt-BR,pt;q=0.9" };
  try {
    const html = await (await fetch(`https://www.google.com/maps/search/${encodeURIComponent(q)}/@${ll},15z?hl=pt-BR&gl=br`, { headers: H, cache: "no-store" })).text();
    const href = html.match(/href="(\/(?:search\?tbm=map|maps\/preview\/place\?)[^"]+)"/)?.[1];
    out.href = href?.slice(0, 300);
    if (href) {
      const corpo = (await (await fetch("https://www.google.com" + href.replace(/&amp;/g, "&"), { headers: H, cache: "no-store" })).text()).replace(/^\)\]\}'\s*/, "");
      const lugares = acharLugares(JSON.parse(corpo));
      out.total = lugares.length;
      out.amostra = lugares.slice(0, 2).map((p) => ({ nome: p[11], p9: p[9], p4: JSON.stringify(p[4])?.slice(0, 200), idx: Object.fromEntries((p as unknown[]).map((v, i) => [i, JSON.stringify(v)?.slice(0, 160)]).filter(([, v]) => v && v !== "null")) }));
      out.aberto = [...corpo.matchAll(/.{0,80}(?:Aberto|Fechado|Fecha às|Abre às).{0,80}/g)].slice(0, 6).map((m) => m[0]);
    }
  } catch (e) {
    out.erroGoogle = String(e);
  }
  for (const [nome, url] of [
    ["osrm_car", "https://router.project-osrm.org/trip/v1/driving/-47.4013,-22.5645;-47.398,-22.566;-47.404,-22.562?source=first&roundtrip=false&overview=simplified"],
    ["osrm_foot", "https://routing.openstreetmap.de/routed-foot/trip/v1/foot/-47.4013,-22.5645;-47.398,-22.566;-47.404,-22.562?source=first&roundtrip=false&overview=simplified"],
  ]) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "basik7-painel" }, cache: "no-store", signal: AbortSignal.timeout(8000) });
      out[nome] = { status: r.status, corpo: (await r.text()).slice(0, 300) };
    } catch (e) {
      out[nome] = String(e);
    }
  }
  return Response.json(out);
}
