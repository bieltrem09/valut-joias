import { describe, expect, it } from "vitest";
import { numeroWhats, situacao } from "./assinaturas";

describe("assinaturas", () => {
  const base = { status: "ativa" as const, venceEm: "2026-12-30", painelUrl: "https://x" };
  it("situação pelo status e pelo vencimento", () => {
    expect(situacao({ ...base, status: "pendente" }, "2026-12-19")).toBe("aguardando");
    expect(situacao({ ...base, painelUrl: null }, "2026-12-19")).toBe("liberar");
    expect(situacao(base, "2026-12-19")).toBe("em-dia");
    expect(situacao(base, "2026-12-27")).toBe("vence-logo");
    expect(situacao(base, "2027-01-02")).toBe("atrasada");
    expect(situacao({ ...base, status: "cancelada" }, "2026-12-19")).toBe("cancelada");
  });
  it("número do WhatsApp sempre com 55", () => {
    expect(numeroWhats("(19) 99969-1376")).toBe("5519999691376");
    expect(numeroWhats("5519999691376")).toBe("5519999691376");
  });
});

describe("teste grátis", () => {
  const t = { status: "teste" as const, venceEm: "2026-12-27", painelUrl: "https://x" };
  it("situação durante e depois do teste", () => {
    expect(situacao({ ...t, painelUrl: null }, "2026-12-20")).toBe("liberar-teste");
    expect(situacao(t, "2026-12-20")).toBe("em-teste");
    expect(situacao(t, "2026-12-25")).toBe("teste-acaba");
    expect(situacao(t, "2026-12-27")).toBe("teste-acaba");
    expect(situacao(t, "2026-12-28")).toBe("teste-acabou");
  });
});
