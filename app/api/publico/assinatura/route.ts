import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { PedidoSchema, salvarPedido } from "@/lib/assinaturas-db";

export const dynamic = "force-dynamic";

const hash = (v: string) => createHash("sha256").update(v).digest();

/** Recebe o pedido de assinatura vindo da demonstração. Só aceita quem manda o segredo combinado (ASSINATURA_TOKEN). */
export async function POST(req: Request) {
  const token = process.env.DB_SCHEMA ? undefined : process.env.ASSINATURA_TOKEN;
  const veio = req.headers.get("x-basik7-token") ?? "";
  if (!token || !timingSafeEqual(hash(token), hash(veio))) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  const p = PedidoSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ erro: "pedido incompleto" }, { status: 400 });
  const id = await salvarPedido(p.data);
  console.log(`[assinaturas] pedido #${id} recebido`);
  return NextResponse.json({ id });
}
