import { z } from "zod";
import { db, ready, schema as s, must } from "@/lib/db";
import { todaySP } from "@/lib/dates";

export const PedidoSchema = z.object({
  nome: z.string().trim().min(2).max(80),
  whatsapp: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 10, "WhatsApp com DDD"),
  email: z.string().trim().email().max(120).optional().or(z.literal("")),
  negocio: z.string().trim().max(80).optional(),
  forma: z.enum(["pix", "cartao"]).default("pix"),
  valor: z.number().min(0).max(10_000),
});
export type PedidoInput = z.input<typeof PedidoSchema>;

/** Grava o pedido de assinatura no banco deste painel e devolve o número dele. */
export async function salvarPedido(p: z.output<typeof PedidoSchema>) {
  await ready();
  const row = must(
    await db
      .insert(s.assinaturas)
      .values({
        nome: p.nome,
        whatsapp: p.whatsapp.replace(/\D/g, ""),
        email: p.email || null,
        negocio: p.negocio || null,
        forma: p.forma,
        valor: p.valor,
        criadoEm: `${todaySP()} ${new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}`,
      })
      .returning({ id: s.assinaturas.id }),
  );
  return row.id;
}
