import { describe, expect, it } from "vitest";
import { estabelecimentoDoLugar, lerHorario } from "./buscar";
import { rotaEmLinhaReta } from "./roteador";

describe("busca de rota", () => {
  it("lê o horário do Google", () => {
    expect(lerHorario('["Aberto · Fecha às 23:00"]')).toEqual({ aberto: true, horario: "Fecha às 23:00" });
    expect(lerHorario('[["Fechado"]],["Fechado · Abre às 18:00"]')).toEqual({ aberto: false, horario: "Abre às 18:00" });
    expect(lerHorario("[]")).toEqual({ aberto: null, horario: null });
  });
  it("monta o estabelecimento a partir do bloco do Google", () => {
    const p: unknown[] = [];
    p[2] = ["R. Cel. Silvério Jordão, 38 - Jardim Piratininga", "Limeira - SP", "13484-335"];
    p[4] = [null, null, null, ["https://search.google.com/local/reviews?placeid=ChIJNTB2qHyAyJQRux4eaqszv4Q"], null, null, null, 4.5, 2501];
    p[9] = [null, null, -22.555671, -47.414664];
    p[10] = "0x94c8807ca8763035:0x84bf33ab6a1e1ebb";
    p[11] = "Pizzaria Nova Vesúvio";
    p[13] = ["Pizzaria"];
    p[78] = "ChIJNTB2qHyAyJQRux4eaqszv4Q";
    p[178] = [["(19) 3451-9951"]];
    p[203] = [["Aberto · Fecha às 23:00"]];
    const e = estabelecimentoDoLugar(p)!;
    expect(e).toMatchObject({ id: "ChIJNTB2qHyAyJQRux4eaqszv4Q", nome: "Pizzaria Nova Vesúvio", lat: -22.555671, rating: 4.5, total: 2501, telefone: "(19) 3451-9951", aberto: true });
  });
  it("sem roteador, ainda devolve ordem, trechos e total", () => {
    const r = rotaEmLinhaReta({
      origem: { lat: 0, lng: 0 },
      paradas: [{ lat: 0, lng: 0.002 }, { lat: 0, lng: 0.001 }],
      transporte: "pe",
      voltar: false,
      manterOrdem: false,
    });
    expect(r.ordem).toEqual([1, 0]);
    expect(r.trechos).toHaveLength(2);
    expect(r.fonte).toBe("reta");
  });
});
