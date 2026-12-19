"use server";

import QRCode from "qrcode";
import { z } from "zod";
import { configAssinatura, pixCopiaECola } from "@/lib/pix";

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
