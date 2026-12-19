/**
 * Pix "copia e cola" (BR Code estático) para a assinatura, sem intermediário:
 * o dinheiro cai direto na chave Pix configurada. Padrão EMV do Banco Central.
 */

const campo = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, "0")}${valor}`;

/** Remove acentos e o que o padrão não aceita, e corta no tamanho máximo. */
const limpar = (s: string, max: number) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 .,@+\-/]/g, "")
    .trim()
    .slice(0, max);

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no campo 63. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function pixCopiaECola(o: { chave: string; nome: string; cidade: string; valor: number; descricao?: string; txid?: string }): string {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", o.chave.trim()) + (o.descricao ? campo("02", limpar(o.descricao, 40)) : "");
  const corpo =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("54", o.valor.toFixed(2)) +
    campo("58", "BR") +
    campo("59", limpar(o.nome, 25) || "BASIK7") +
    campo("60", limpar(o.cidade, 15) || "BRASIL") +
    campo("62", campo("05", (o.txid ?? "***").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) +
    "6304";
  return corpo + crc16(corpo);
}

/** Configuração da assinatura vinda das variáveis de ambiente (ausente = checkout avisa e manda para o WhatsApp). */
export function configAssinatura() {
  const chave = process.env.ASSINATURA_PIX_CHAVE?.trim() || "";
  return {
    preco: Number(process.env.ASSINATURA_PRECO) || 27,
    pix: chave
      ? { chave, nome: process.env.ASSINATURA_PIX_NOME?.trim() || "BASIK7", cidade: process.env.ASSINATURA_PIX_CIDADE?.trim() || "LIMEIRA" }
      : null,
    linkCartao: process.env.ASSINATURA_LINK_CARTAO?.trim() || null,
    whatsapp: process.env.DEMO_WHATSAPP?.replace(/\D/g, "") || null,
  };
}
