import { buscarEstabelecimentos } from "@/lib/rota/buscar";
import { ranquear } from "@/lib/rota/ranking";
import { ESTABELECIMENTOS_DEMO } from "@/lib/rota/seed-demo";
import { BuscaSchema, type ResultadoBusca } from "@/lib/rota/tipos";

/** Comércios do nicho perto de você, já filtrados e ranqueados (até 10). */
export async function POST(req: Request) {
  const corpo = (await req.json().catch(() => null)) as { demo?: boolean } | null;
  const b = BuscaSchema.safeParse(corpo);
  if (!b.success) return Response.json({ erro: "Busca inválida. Confira o nicho e a posição." }, { status: 400 });
  if (corpo?.demo) {
    const r: ResultadoBusca = {
      estabelecimentos: ranquear(ESTABELECIMENTOS_DEMO, { modo: b.data.modo, minAvaliacoes: 0, soAbertos: false }),
      encontrados: ESTABELECIMENTOS_DEMO.length,
      demo: true,
    };
    return Response.json(r);
  }
  try {
    return Response.json(await buscarEstabelecimentos(b.data));
  } catch (e) {
    console.error("[rota] busca falhou:", e);
    return Response.json({ erro: "A busca do Google não respondeu agora. Tente de novo em instantes." }, { status: 502 });
  }
}

/** O mesmo, por endereço (para conferir a busca no navegador): ?nicho=&lat=&lng=&raio= */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const b = BuscaSchema.safeParse({
    nicho: q.get("nicho") ?? "",
    posicao: { lat: Number(q.get("lat")), lng: Number(q.get("lng")) },
    raio: Number(q.get("raio") ?? 1000),
    modo: q.get("modo") ?? "melhorar",
    minAvaliacoes: Number(q.get("min") ?? 0),
    soAbertos: q.get("abertos") === "1",
  });
  if (!b.success) return Response.json({ erro: "Busca inválida." }, { status: 400 });
  try {
    return Response.json(await buscarEstabelecimentos(b.data));
  } catch (e) {
    console.error("[rota] busca falhou:", e);
    return Response.json({ erro: "A busca do Google não respondeu agora." }, { status: 502 });
  }
}
