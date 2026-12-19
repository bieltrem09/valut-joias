/** Regras das assinaturas: situação de cada uma e mensagens prontas de WhatsApp. */
import type { Assinatura } from "@/lib/db/schema";
import { formatBRL } from "@/lib/format";

export type Situacao = "aguardando" | "liberar" | "em-dia" | "vence-logo" | "atrasada" | "cancelada";

const DIA = 86_400_000;
export const diasAte = (data: string, hoje: string) => Math.round((Date.parse(data) - Date.parse(hoje)) / DIA);

export function situacao(a: Pick<Assinatura, "status" | "venceEm" | "painelUrl">, hoje: string): Situacao {
  if (a.status === "cancelada") return "cancelada";
  if (a.status === "pendente") return "aguardando";
  if (!a.painelUrl) return "liberar";
  if (!a.venceEm) return "em-dia";
  const d = diasAte(a.venceEm, hoje);
  if (d < 0) return "atrasada";
  if (d <= 5) return "vence-logo";
  return "em-dia";
}

export const ROTULO: Record<Situacao, string> = {
  aguardando: "Aguardando pagamento",
  liberar: "Pago · liberar painel",
  "em-dia": "Ativa",
  "vence-logo": "Vence logo",
  atrasada: "Atrasada",
  cancelada: "Cancelada",
};

/** Número com DDI 55 para o link do WhatsApp. */
export function numeroWhats(tel: string) {
  const d = tel.replace(/\D/g, "").replace(/^0+/, "");
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
}

const primeiro = (nome: string) => nome.trim().split(/\s+/)[0];

export const mensagens = {
  pix: (a: Assinatura) =>
    `Oi, ${primeiro(a.nome)}! Aqui é do Basik7. Recebi seu pedido #${a.id} do plano mensal de ${formatBRL(a.valor)}. Vou te mandar a chave Pix aqui; assim que pagar, me envia o comprovante que eu já libero seu painel.`,
  liberado: (a: Assinatura) =>
    `Pagamento confirmado, ${primeiro(a.nome)}! Seu painel do Basik7 está liberado${a.painelUrl ? `: ${a.painelUrl}` : ""}. Instala no celular pelo Chrome em "Instalar app". Qualquer dúvida, me chama aqui.`,
  renovar: (a: Assinatura) =>
    `Oi, ${primeiro(a.nome)}! Sua assinatura do Basik7 (pedido #${a.id}) vence${a.venceEm ? ` em ${a.venceEm.split("-").reverse().join("/")}` : " em breve"}. Te mando o Pix de ${formatBRL(a.valor)} pra renovar mais um mês?`,
};

export const linkWhats = (tel: string, texto: string) => `https://wa.me/${numeroWhats(tel)}?text=${encodeURIComponent(texto)}`;
