"use client";

import { RollingNumber } from "@/components/ui/rolling-number";
import { formatarDistancia, formatarDuracao } from "@/lib/rota/geo";
import { formatBRL } from "@/lib/format";

export function ResumoRota({
  paradas,
  distanciaM,
  duracaoS,
  ticketMedio,
  transporte,
}: {
  paradas: number;
  distanciaM: number;
  duracaoS: number;
  ticketMedio: number;
  transporte: "pe" | "carro";
}) {
  const potencial = paradas * ticketMedio;
  return (
    <dl className="grid grid-cols-3 divide-x divide-border rounded-control ring-1 ring-border">
      <div className="grid gap-0.5 px-3 py-2.5">
        <dt className="text-11 text-muted-foreground">Distância</dt>
        <dd className="font-mono text-20 font-medium tracking-[-0.02em] tabular md:text-28">
          <RollingNumber value={distanciaM} format={formatarDistancia} contar={false} />
        </dd>
      </div>
      <div className="grid gap-0.5 px-3 py-2.5">
        <dt className="text-11 text-muted-foreground">{transporte === "pe" ? "A pé" : "De carro"}</dt>
        <dd className="font-mono text-20 font-medium tracking-[-0.02em] tabular md:text-28">
          <RollingNumber value={duracaoS} format={formatarDuracao} contar={false} />
        </dd>
      </div>
      <div className="grid gap-0.5 px-3 py-2.5" title={ticketMedio ? `${paradas} paradas × ticket médio de ${formatBRL(ticketMedio)}` : "Registre vendas para calcular"}>
        <dt className="text-11 text-muted-foreground">Potencial</dt>
        <dd className="font-mono text-20 font-medium tracking-[-0.02em] text-profit tabular md:text-28">
          {ticketMedio ? <RollingNumber value={potencial} format={(v) => formatBRL(Math.round(v))} contar={false} /> : "—"}
        </dd>
      </div>
    </dl>
  );
}

export const resumoTexto = (paradas: number, distanciaM: number, duracaoS: number, transporte: "pe" | "carro") =>
  `${paradas} ${paradas === 1 ? "parada" : "paradas"} · ${formatarDistancia(distanciaM)} · ${formatarDuracao(duracaoS)}${transporte === "pe" ? " a pé" : " de carro"}`;
