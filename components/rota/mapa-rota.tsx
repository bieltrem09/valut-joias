"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useTheme } from "next-themes";
import type { Ponto } from "@/lib/rota/geo";
import type { Posicao } from "@/hooks/use-posicao-atual";
import type { ParadaRota } from "@/hooks/use-rota";

type Props = {
  posicao: Posicao | null;
  paradas: ParadaRota[];
  linha: Ponto[];
  proximaId: string | null;
  feitas: Set<string>;
  visitadas: string[];
  passando: Set<string>;
  selecionada: string | null;
  onSelecionar: (id: string) => void;
  seguir: boolean;
  onParouDeSeguir: () => void;
  /** Espaço ocupado pelo painel por cima do mapa (lista no computador, gaveta no celular). */
  folga: { esquerda: number; baixo: number };
};

const TILES = {
  claro: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
  escuro: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
};

/** Índice do ponto da linha mais perto de p. */
function maisPerto(linha: Ponto[], p: Ponto) {
  let melhor = 0;
  let d = Infinity;
  for (let i = 0; i < linha.length; i++) {
    const di = (linha[i].lat - p.lat) ** 2 + (linha[i].lng - p.lng) ** 2;
    if (di < d) [melhor, d] = [i, di];
  }
  return melhor;
}

/** Ponto que deixa `alvo` no meio da parte visível do mapa (descontando a gaveta ou o painel). */
function centroVisivel(m: L.Map, alvo: L.LatLng, folga: Props["folga"]) {
  return m.unproject(m.project(alvo).add([-folga.esquerda / 2, folga.baixo / 2]));
}

const reduzido = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function MapaRota(p: Props) {
  const el = React.useRef<HTMLDivElement>(null);
  const mapa = React.useRef<L.Map | null>(null);
  const tiles = React.useRef<L.TileLayer | null>(null);
  const camadaRota = React.useRef<L.LayerGroup | null>(null);
  const camadaPins = React.useRef<L.LayerGroup | null>(null);
  const eu = React.useRef<{ ponto: L.Marker; halo: L.Circle } | null>(null);
  const linhaDesenhada = React.useRef<string>("");
  const cb = React.useRef(p);
  cb.current = p;
  const { resolvedTheme } = useTheme();

  // Cria o mapa uma vez.
  React.useEffect(() => {
    if (!el.current || mapa.current) return;
    const m = L.map(el.current, { zoomControl: false, attributionControl: true, center: [-22.9056, -47.0608], zoom: 14 });
    L.control.zoom({ position: "topright" }).addTo(m);
    m.attributionControl.setPrefix(false);
    camadaRota.current = L.layerGroup().addTo(m);
    camadaPins.current = L.layerGroup().addTo(m);
    m.on("dragstart", () => cb.current.onParouDeSeguir());
    mapa.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      mapa.current = null;
    };
  }, []);

  // Mapa claro ou escuro, seguindo o tema do painel.
  React.useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    tiles.current?.remove();
    tiles.current = L.tileLayer(resolvedTheme === "light" ? TILES.claro : TILES.escuro, {
      maxZoom: 20,
      subdomains: "abcd",
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(m);
  }, [resolvedTheme]);

  // Trajeto: contorno claro por baixo, trecho já feito em cinza, trecho até a próxima parada em destaque.
  const chaveLinha = p.linha.length ? `${p.linha.length}:${p.linha[0].lat}:${p.linha.at(-1)!.lng}` : "";
  React.useEffect(() => {
    const m = mapa.current;
    const g = camadaRota.current;
    if (!m || !g) return;
    g.clearLayers();
    if (p.linha.length < 2) return;
    const ll = (pts: Ponto[]) => pts.map((x) => [x.lat, x.lng] as L.LatLngTuple);
    const proxima = p.paradas.find((x) => x.id === p.proximaId);
    const iEu = p.posicao ? maisPerto(p.linha, p.posicao) : 0;
    const iProx = proxima ? Math.max(iEu, maisPerto(p.linha, proxima)) : iEu;
    L.polyline(ll(p.linha), { className: "rota-contorno", weight: 8, interactive: false }).addTo(g);
    if (iEu > 0) L.polyline(ll(p.linha.slice(0, iEu + 1)), { className: "rota-feita", weight: 5, interactive: false }).addTo(g);
    const resto = L.polyline(ll(p.linha.slice(iEu)), { className: "rota-linha", weight: 5, interactive: false }).addTo(g);
    if (iProx > iEu) L.polyline(ll(p.linha.slice(iEu, iProx + 1)), { className: "rota-fluxo", weight: 5, interactive: false }).addTo(g);

    // Rota nova: desenha da origem ao fim e enquadra tudo.
    if (linhaDesenhada.current !== chaveLinha) {
      linhaDesenhada.current = chaveLinha;
      const path = resto.getElement() as SVGPathElement | undefined;
      if (path && !reduzido()) {
        const len = path.getTotalLength();
        path.style.strokeDasharray = `${len}`;
        path.style.strokeDashoffset = `${len}`;
        path.getBoundingClientRect();
        path.style.transition = "stroke-dashoffset 700ms cubic-bezier(0.23, 1, 0.32, 1)";
        path.style.strokeDashoffset = "0";
        window.setTimeout(() => {
          path.style.strokeDasharray = "";
          path.style.transition = "";
        }, 760);
      }
      const pts = [...p.linha, ...p.paradas, ...(p.posicao ? [p.posicao] : [])];
      m.fitBounds(L.latLngBounds(ll(pts)), {
        paddingTopLeft: [p.folga.esquerda + 24, 24],
        paddingBottomRight: [24, p.folga.baixo + 24],
        animate: !reduzido(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveLinha, p.proximaId, p.posicao?.lat, p.posicao?.lng, p.feitas]);

  // Pinos numerados das paradas.
  React.useEffect(() => {
    const g = camadaPins.current;
    if (!g) return;
    g.clearLayers();
    p.paradas.forEach((x, i) => {
      const estado = p.visitadas.includes(x.id)
        ? "visitada"
        : p.feitas.has(x.id)
          ? "pulada"
          : x.id === p.proximaId
            ? "proxima"
            : p.passando.has(x.id)
              ? "passando"
              : "normal";
      const grande = estado === "proxima";
      const icon = L.divIcon({
        className: "",
        html: `<span class="rota-pin" data-estado="${estado}" data-sel="${x.id === p.selecionada}" aria-hidden="true">${i + 1}</span>`,
        iconSize: grande ? [36, 36] : [28, 28],
        iconAnchor: grande ? [18, 18] : [14, 14],
      });
      L.marker([x.lat, x.lng], { icon, title: `Parada ${i + 1}: ${x.nome}`, keyboard: true, zIndexOffset: grande ? 1000 : 0 })
        .on("click", () => cb.current.onSelecionar(x.id))
        .addTo(g);
    });
  }, [p.paradas, p.proximaId, p.feitas, p.visitadas, p.passando, p.selecionada]);

  // Você: ponto com halo de precisão e cone de direção; desliza entre leituras em vez de pular.
  React.useEffect(() => {
    const m = mapa.current;
    if (!m || !p.posicao) return;
    const alvo = L.latLng(p.posicao.lat, p.posicao.lng);
    const html = `<span class="rota-eu">${p.posicao.heading != null ? `<span class="rota-eu-cone" style="transform:rotate(${p.posicao.heading}deg)"></span>` : ""}<span class="rota-eu-ponto"></span></span>`;
    if (!eu.current) {
      eu.current = {
        halo: L.circle(alvo, { radius: p.posicao.precisao, className: "rota-eu-halo", weight: 1, interactive: false }).addTo(m),
        ponto: L.marker(alvo, { icon: L.divIcon({ className: "", html, iconSize: [44, 44], iconAnchor: [22, 22] }), interactive: false, zIndexOffset: 2000 }).addTo(m),
      };
      if (!linhaDesenhada.current) {
        m.setView(alvo, 16, { animate: false });
        m.panTo(centroVisivel(m, alvo, cb.current.folga), { animate: false });
      }
      return;
    }
    const { ponto, halo } = eu.current;
    ponto.setIcon(L.divIcon({ className: "", html, iconSize: [44, 44], iconAnchor: [22, 22] }));
    halo.setRadius(p.posicao.precisao);
    const de = ponto.getLatLng();
    if (reduzido()) {
      ponto.setLatLng(alvo);
      halo.setLatLng(alvo);
    } else {
      const t0 = performance.now();
      let raf = 0;
      const passo = (t: number) => {
        const k = Math.min(1, (t - t0) / 800);
        const atual = L.latLng(de.lat + (alvo.lat - de.lat) * k, de.lng + (alvo.lng - de.lng) * k);
        ponto.setLatLng(atual);
        halo.setLatLng(atual);
        if (k < 1) raf = requestAnimationFrame(passo);
      };
      raf = requestAnimationFrame(passo);
      if (p.seguir) m.panTo(centroVisivel(m, alvo, cb.current.folga), { animate: true, duration: 0.8 });
      return () => cancelAnimationFrame(raf);
    }
    if (p.seguir) m.panTo(centroVisivel(m, alvo, cb.current.folga), { animate: false });
  }, [p.posicao, p.seguir]);

  // Card escolhido na lista: centraliza no pino.
  React.useEffect(() => {
    const m = mapa.current;
    const x = p.paradas.find((y) => y.id === p.selecionada);
    if (m && x) m.panTo(centroVisivel(m, L.latLng(x.lat, x.lng), cb.current.folga), { animate: !reduzido() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.selecionada]);

  return <div ref={el} className="mapa-rota size-full" role="region" aria-label="Mapa da rota. A lista de paradas tem as mesmas informações." />;
}
