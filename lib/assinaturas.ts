/** Regras das assinaturas: situação de cada uma e mensagens prontas de WhatsApp. */
import type { Assinatura } from "@/lib/db/schema";
import { formatBRL } from "@/lib/format";
import { DIAS_GRATIS } from "@/lib/plano";

export type Situacao = "aguardando" | "liberar-teste" | "em-teste" | "teste-acaba" | "teste-acabou" | "liberar" | "em-dia" | "vence-logo" | "atrasada" | "cancelada";

const DIA = 86_400_000;
export const diasAte = (data: string, hoje: string) => Math.round((Date.parse(data) - Date.parse(hoje)) / DIA);

export function situacao(a: Pick<Assinatura, "status" | "venceEm" | "painelUrl">, hoje: string): Situacao {
  if (a.status === "cancelada") return "cancelada";
  if (a.status === "pendente") return "aguardando";
  if (a.status === "teste") {
    if (!a.painelUrl) return "liberar-teste";
    if (!a.venceEm) return "em-teste";
    const d = diasAte(a.venceEm, hoje);
    return d < 0 ? "teste-acabou" : d <= 2 ? "teste-acaba" : "em-teste";
  }
  if (!a.painelUrl) return "liberar";
  if (!a.venceEm) return "em-dia";
  const d = diasAte(a.venceEm, hoje);
  if (d < 0) return "atrasada";
  if (d <= 5) return "vence-logo";
  return "em-dia";
}

export const ROTULO: Record<Situacao, string> = {
  aguardando: "Novo pedido",
  "liberar-teste": "Teste grátis · liberar painel",
  "em-teste": "Em teste grátis",
  "teste-acaba": "Teste acaba logo",
  "teste-acabou": "Teste acabou",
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
const dataBR = (d: string) => d.split("-").reverse().join("/");

export const mensagens = {
  pix: (a: Assinatura) =>
    `Oi, ${primeiro(a.nome)}! Aqui é do Basik7. Recebi seu pedido #${a.id} do plano mensal de ${formatBRL(a.valor)}. Vou te mandar a chave Pix aqui; assim que pagar, me envia o comprovante que eu já libero seu painel.`,
  teste: (a: Assinatura) =>
    `Oi, ${primeiro(a.nome)}! Aqui é do Basik7. Seus ${DIAS_GRATIS} dias grátis começaram${a.painelUrl ? `: ${a.painelUrl}` : ""}. Instala no celular pelo Chrome em "Instalar app". O teste vale até ${a.venceEm ? dataBR(a.venceEm) : "daqui a uma semana"}; depois, para continuar, é ${formatBRL(a.valor)}/mês. Qualquer dúvida, me chama aqui.`,
  fimTeste: (a: Assinatura, hoje: string) => {
    const d = a.venceEm ? diasAte(a.venceEm, hoje) : 0;
    const quando = d < 0 ? `terminou em ${dataBR(a.venceEm!)}` : d === 0 ? "termina hoje" : `termina em ${dataBR(a.venceEm!)}`;
    return `Oi, ${primeiro(a.nome)}! Seu teste grátis do Basik7 (pedido #${a.id}) ${quando}. Gostou? Para continuar com o painel, o plano é ${formatBRL(a.valor)}/mês. Te mando o Pix?`;
  },
  liberado: (a: Assinatura) =>
    `Pagamento confirmado, ${primeiro(a.nome)}! Seu painel do Basik7 está liberado${a.painelUrl ? `: ${a.painelUrl}` : ""}. Instala no celular pelo Chrome em "Instalar app". Qualquer dúvida, me chama aqui.`,
  renovar: (a: Assinatura) =>
    `Oi, ${primeiro(a.nome)}! Sua assinatura do Basik7 (pedido #${a.id}) vence${a.venceEm ? ` em ${a.venceEm.split("-").reverse().join("/")}` : " em breve"}. Te mando o Pix de ${formatBRL(a.valor)} pra renovar mais um mês?`,
};

export const linkWhats = (tel: string, texto: string) => `https://wa.me/${numeroWhats(tel)}?text=${encodeURIComponent(texto)}`;
