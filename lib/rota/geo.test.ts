import { describe, expect, it } from "vitest";
import { comprimentoM, decodificarPolilinha, distanciaAteLinha, distanciaM, formatarDistancia, formatarDuracao } from "./geo";

describe("geo", () => {
  it("haversine: 1 grau de latitude ≈ 111 km", () => {
    expect(distanciaM({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeGreaterThan(111_000);
    expect(distanciaM({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeLessThan(111_300);
  });
  it("decodifica a polilinha de exemplo do Google", () => {
    const p = decodificarPolilinha("_p~iF~ps|U_ulLnnqC_mqNvxq`@");
    expect(p).toHaveLength(3);
    expect(p[0]).toEqual({ lat: 38.5, lng: -120.2 });
    expect(p[2]).toEqual({ lat: 43.252, lng: -126.453 });
  });
  it("distância até a linha: em cima é 0, ao lado é a perpendicular", () => {
    const linha = [{ lat: -22.5, lng: -47.4 }, { lat: -22.5, lng: -47.39 }];
    expect(distanciaAteLinha({ lat: -22.5, lng: -47.395 }, linha)).toBeLessThan(1);
    const lado = distanciaAteLinha({ lat: -22.5009, lng: -47.395 }, linha);
    expect(lado).toBeGreaterThan(95);
    expect(lado).toBeLessThan(105);
  });
  it("soma trechos", () => {
    const a = { lat: 0, lng: 0 };
    const b = { lat: 0.001, lng: 0 };
    expect(comprimentoM([a, b, a])).toBeCloseTo(2 * distanciaM(a, b));
  });
  it("formata", () => {
    expect(formatarDistancia(320)).toBe("320 m");
    expect(formatarDistancia(2400)).toBe("2,4 km");
    expect(formatarDuracao(31 * 60)).toBe("31 min");
    expect(formatarDuracao(72 * 60)).toBe("1 h 12 min");
  });
});
