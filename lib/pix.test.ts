import { describe, expect, it } from "vitest";
import { crc16, pixCopiaECola } from "./pix";

describe("pix", () => {
  it("CRC16-CCITT confere com o valor de referência", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("monta o copia e cola com valor, nome e CRC válido", () => {
    const c = pixCopiaECola({ chave: "fulano@exemplo.com", nome: "Gabriel Ção", cidade: "Limeira", valor: 27, txid: "BASIK7" });
    expect(c.startsWith("000201")).toBe(true);
    expect(c).toContain("0014br.gov.bcb.pix0118fulano@exemplo.com");
    expect(c).toContain("540527.00");
    expect(c).toContain("5911Gabriel Cao");
    expect(c).toContain("6007Limeira");
    expect(c.slice(-4)).toBe(crc16(c.slice(0, -4)));
  });
});
