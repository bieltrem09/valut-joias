"use client";

import * as React from "react";

export type EstadoPosicao = "idle" | "pedindo" | "ativa" | "negada" | "indisponivel" | "erro";

export type Posicao = {
  lat: number;
  lng: number;
  /** Raio de incerteza em metros. */
  precisao: number;
  heading: number | null;
  speed: number | null;
  timestamp: number;
};

const OPCOES: PositionOptions = { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 };
/** Acima disso a leitura é descartada (depois que já houver uma boa). */
const PRECISAO_MAX = 60;

/**
 * Posição do celular em tempo real, com o ruído do GPS suavizado (média das 3 últimas leituras boas).
 * Pausa quando a aba sai de vista. Só funciona em HTTPS ou localhost.
 */
export function usePosicaoAtual(ativo: boolean) {
  const [estado, setEstado] = React.useState<EstadoPosicao>("idle");
  const [posicao, setPosicao] = React.useState<Posicao | null>(null);
  const ultimas = React.useRef<Posicao[]>([]);

  React.useEffect(() => {
    if (!ativo) return;
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setEstado("indisponivel");
      return;
    }
    let id: number | null = null;
    const iniciar = () => {
      if (id !== null) return;
      setEstado((e) => (e === "ativa" ? e : "pedindo"));
      id = navigator.geolocation.watchPosition(
        (p) => {
          const leitura: Posicao = {
            lat: p.coords.latitude,
            lng: p.coords.longitude,
            precisao: p.coords.accuracy,
            heading: p.coords.heading != null && !Number.isNaN(p.coords.heading) ? p.coords.heading : null,
            speed: p.coords.speed,
            timestamp: p.timestamp,
          };
          const temBoa = ultimas.current.some((u) => u.precisao <= PRECISAO_MAX);
          if (leitura.precisao > PRECISAO_MAX && temBoa) return;
          ultimas.current = [...ultimas.current, leitura].slice(-3);
          const n = ultimas.current.length;
          setPosicao({
            ...leitura,
            lat: ultimas.current.reduce((s, u) => s + u.lat, 0) / n,
            lng: ultimas.current.reduce((s, u) => s + u.lng, 0) / n,
          });
          setEstado("ativa");
        },
        (e) => setEstado(e.code === e.PERMISSION_DENIED ? "negada" : e.code === e.POSITION_UNAVAILABLE ? "indisponivel" : "erro"),
        OPCOES,
      );
    };
    const parar = () => {
      if (id !== null) navigator.geolocation.clearWatch(id);
      id = null;
    };
    const aoMudarVisibilidade = () => (document.hidden ? parar() : iniciar());
    iniciar();
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => {
      parar();
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    };
  }, [ativo]);

  return { estado, posicao };
}
