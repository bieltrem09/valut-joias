import { describe, expect, it } from "vitest";
import { esquemaDe, nomeCurto, planoPainel, slugProjeto } from "./novo-cliente";

describe("novo painel de assinante", () => {
  it("monta o mesmo plano usado no painel do Nilo NFC", () => {
    const p = planoPainel({ nome: "Jose Ronaldo Cunha", email: "Cliente@Exemplo.com ", negocio: "Nilo NFC" });
    expect(p.projeto).toBe("nilo-nfc");
    expect(p.esquema).toBe("nilo_nfc");
    expect(p.url).toBe("https://nilo-nfc.vercel.app");
    expect(Object.fromEntries(p.variaveis.map((v) => [v.key, v.value]))).toEqual({
      DB_SCHEMA: "nilo_nfc",
      OWNER_NAME: "Jose Ronaldo",
      OWNER_EMAIL: "cliente@exemplo.com",
      PUBLIC_URL: "https://nilo-nfc.vercel.app",
    });
  });

  it("tira acentos e símbolos e começa com letra", () => {
    expect(slugProjeto("Placas São João & Cia!")).toBe("placas-sao-joao-cia");
    expect(slugProjeto("7 Estrelas")).toBe("p-7-estrelas");
    expect(esquemaDe("placas-sao-joao-cia")).toBe("placas_sao_joao_cia");
  });

  it("sem e-mail não cria OWNER_EMAIL e evita nomes reservados", () => {
    const p = planoPainel({ nome: "Ana", negocio: "Basik7" });
    expect(p.projeto).toBe("basik7-painel");
    expect(p.variaveis.some((v) => v.key === "OWNER_EMAIL")).toBe(false);
    expect(nomeCurto("  Maria   da Silva ")).toBe("Maria Silva");
  });

  it("sufixo separa dois clientes com o mesmo nome de negócio", () => {
    expect(planoPainel({ nome: "X", negocio: "Nilo NFC" }, "Recife").projeto).toBe("nilo-nfc-recife");
  });
});
