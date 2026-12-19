import { z } from "zod";
import { lugaresDaPagina } from "@/lib/ficha-google";

/** Endereço digitado → coordenadas (quando o GPS foi negado). Usa a busca pública do Google Maps. */
export async function POST(req: Request) {
  const b = z.object({ endereco: z.string().trim().min(4).max(200) }).safeParse(await req.json().catch(() => null));
  if (!b.success) return Response.json({ erro: "Digite o endereço com rua e cidade." }, { status: 400 });
  try {
    const lugares = await lugaresDaPagina(`https://www.google.com/maps?q=${encodeURIComponent(b.data.endereco)}&hl=pt-BR&gl=br`);
    for (const p of lugares) {
      const pt = Array.isArray(p[9]) ? (p[9] as unknown[]) : [];
      if (typeof pt[2] === "number" && typeof pt[3] === "number") return Response.json({ lat: pt[2], lng: pt[3], nome: String(p[11]) });
    }
    return Response.json({ erro: "Não achei esse endereço. Tente com o número e a cidade." }, { status: 404 });
  } catch (e) {
    console.error("[rota] endereço:", e);
    return Response.json({ erro: "A busca do endereço não respondeu. Tente de novo." }, { status: 502 });
  }
}
