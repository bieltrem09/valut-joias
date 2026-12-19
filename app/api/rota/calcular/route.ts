import { calcularRota } from "@/lib/rota/roteador";
import { RotaSchema } from "@/lib/rota/tipos";

/** Melhor ordem de visita e trajeto pelas ruas, da sua posição até a última parada. */
export async function POST(req: Request) {
  const p = RotaSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ erro: "Rota inválida." }, { status: 400 });
  return Response.json(await calcularRota(p.data));
}
