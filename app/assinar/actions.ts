"use server";

import QRCode from "qrcode";
import { z } from "zod";
import { configAssinatura, pixCopiaECola } from "@/lib/pix";
import { modoDemo } from "@/lib/db";
import { PedidoSchema, salvarPedido, type PedidoInput } from "@/lib/assinaturas-db";

const Pedido = z.object({ nome: z.string().trim().min(2).max(80), negocio: z.string().trim().max(80).optional() });

/** Gera o Pix da primeira mensalidade (copia e cola + QR code). */
export async function gerarPixAssinatura(input: z.input<typeof Pedido>): Promise<{ ok: true; codigo: string; qr: string; valor: number } | { ok: false; error: string }> {
  const p = Pedido.safeParse(input);
  if (!p.success) return { ok: false, error: "Digite seu nome para gerar o Pix." };
  const c = configAssinatura();
  if (!c.pix) return { ok: false, error: "O Pix ainda não foi configurado. Fale com a gente pelo WhatsApp." };
  const codigo = pixCopiaECola({ ...c.pix, valor: c.preco, descricao: "Assinatura Basik7", txid: "BASIK7" });
  const qr = await QRCode.toString(codigo, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  return { ok: true, codigo, qr, valor: c.preco };
}

/**
 * Registra o pedido de assinatura e devolve o número dele.
 * Na demonstração o banco é de mentira, então o pedido vai para o painel principal (ASSINATURA_API).
 * Se não der para registrar, devolve id null: o WhatsApp abre do mesmo jeito, com os dados na mensagem.
 */
export async function registrarPedido(input: Omit<PedidoInput, "valor">): Promise<{ ok: true; id: number | null } | { ok: false; error: string }> {
  const valor = configAssinatura().preco;
  const p = PedidoSchema.safeParse({ ...input, valor });
  if (!p.success) {
    const campo = p.error.issues[0]?.path[0];
    return { ok: false, error: campo === "whatsapp" ? "Digite seu WhatsApp com DDD." : campo === "email" ? "Confira o e-mail." : "Digite seu nome completo." };
  }
  try {
    if (!modoDemo) return { ok: true, id: await salvarPedido(p.data) };
    const api = process.env.ASSINATURA_API;
    const token = process.env.ASSINATURA_TOKEN;
    if (!api || !token) return { ok: true, id: null };
    const res = await fetch(api, {
      method: "POST",
      headers: { "content-type": "application/json", "x-basik7-token": token },
      body: JSON.stringify(p.data),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`painel respondeu ${res.status}`);
    const { id } = (await res.json()) as { id: number };
    return { ok: true, id };
  } catch (e) {
    console.error("[assinaturas] não registrou o pedido:", e instanceof Error ? e.message : e);
    return { ok: true, id: null };
  }
}
