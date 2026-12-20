"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, ready, schema as s, modoDemo } from "@/lib/db";
import { addDays, todaySP } from "@/lib/dates";
import { DIAS_GRATIS } from "@/lib/plano";

type Result = { ok: true } | { ok: false; error: string };

const Id = z.number().int().positive();

async function atualizar(id: number, valores: Partial<typeof s.assinaturas.$inferInsert>): Promise<Result> {
  if (modoDemo) return { ok: false, error: "Indisponível na demonstração." };
  if (!Id.safeParse(id).success) return { ok: false, error: "Pedido inválido." };
  await ready();
  await db.update(s.assinaturas).set(valores).where(eq(s.assinaturas.id, id));
  revalidatePath("/assinaturas");
  return { ok: true };
}

/** Começa o teste grátis: vale DIAS_GRATIS dias a partir de hoje. */
export async function iniciarTeste(id: number) {
  return atualizar(id, { status: "teste", venceEm: addDays(todaySP(), DIAS_GRATIS) });
}

/** Pagamento recebido: vale 30 dias a partir de hoje. */
export async function marcarPago(id: number) {
  const hoje = todaySP();
  return atualizar(id, { status: "ativa", pagoEm: hoje, venceEm: addDays(hoje, 30) });
}

/** Mais um mês pago: soma 30 dias ao vencimento (ou a hoje, se já venceu). */
export async function renovar(id: number) {
  if (modoDemo) return { ok: false as const, error: "Indisponível na demonstração." };
  if (!Id.safeParse(id).success) return { ok: false as const, error: "Pedido inválido." };
  await ready();
  const [a] = await db.select().from(s.assinaturas).where(eq(s.assinaturas.id, id));
  if (!a) return { ok: false as const, error: "Pedido não encontrado." };
  const hoje = todaySP();
  const base = a.venceEm && a.venceEm > hoje ? a.venceEm : hoje;
  return atualizar(id, { status: "ativa", pagoEm: hoje, venceEm: addDays(base, 30) });
}

export async function salvarPainel(id: number, painelUrl: string, observacao: string) {
  const url = painelUrl.trim();
  if (url && !/^https?:\/\/\S+$/i.test(url)) return { ok: false as const, error: "Cole o endereço completo, começando com https://" };
  return atualizar(id, { painelUrl: url || null, observacao: observacao.trim().slice(0, 500) || null });
}

export async function cancelar(id: number) {
  return atualizar(id, { status: "cancelada" });
}

export async function reativar(id: number) {
  return atualizar(id, { status: "pendente" });
}
