"use client";

import * as React from "react";
import { Reorder } from "motion/react";
import type { ModoNota } from "@/lib/rota/ranking";
import type { ParadaRota } from "@/hooks/use-rota";
import { ParadaCard, type EstadoParada } from "./parada-card";

export function ListaParadas({
  paradas,
  proximaId,
  visitadas,
  puladas,
  passando,
  selecionada,
  modo,
  transporte,
  onSelecionar,
  onRegistrar,
  onPular,
  onReordenar,
}: {
  paradas: ParadaRota[];
  proximaId: string | null;
  visitadas: string[];
  puladas: string[];
  passando: Set<string>;
  selecionada: string | null;
  modo: ModoNota;
  transporte: "pe" | "carro";
  onSelecionar: (id: string) => void;
  onRegistrar: (p: ParadaRota) => void;
  onPular: (id: string) => void;
  onReordenar: (ids: string[]) => void;
}) {
  const [ordem, setOrdem] = React.useState(() => paradas.map((p) => p.id));
  React.useEffect(() => setOrdem(paradas.map((p) => p.id)), [paradas]);
  const porId = new Map(paradas.map((p) => [p.id, p]));
  const estado = (id: string): EstadoParada =>
    visitadas.includes(id) ? "visitada" : puladas.includes(id) ? "pulada" : id === proximaId ? "proxima" : "normal";

  return (
    <Reorder.Group
      axis="y"
      values={ordem}
      onReorder={setOrdem}
      as="ol"
      aria-label="Paradas na ordem de visita"
      className="grid gap-2"
      onPointerUp={() => {
        if (ordem.join() !== paradas.map((p) => p.id).join()) onReordenar(ordem);
      }}
    >
      {ordem.map((id, i) => {
        const p = porId.get(id);
        if (!p) return null;
        const e = estado(id);
        return (
          <ParadaCard
            key={id}
            parada={p}
            numero={i + 1}
            indice={i}
            estado={e}
            passando={passando.has(id)}
            selecionada={selecionada === id}
            modo={modo}
            transporte={transporte}
            onSelecionar={() => onSelecionar(id)}
            onRegistrar={() => onRegistrar(p)}
            onPular={() => onPular(id)}
            ordenavel={e !== "visitada" && e !== "pulada"}
          />
        );
      })}
    </Reorder.Group>
  );
}
