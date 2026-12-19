"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Footprints, Car } from "lucide-react";
import { NICHOS_RAPIDOS } from "@/lib/rota/nichos";
import { RAIOS } from "@/lib/rota/tipos";
import type { Filtros } from "@/hooks/use-rota";
import { formatarDistancia } from "@/lib/rota/geo";
import { cn } from "@/lib/utils";
import { fieldClass } from "@/components/ui/input";

const MODOS = [
  { id: "melhorar", label: "Mais a melhorar", apoio: "Nota baixa ou poucas avaliações: a placa resolve um problema que o dono sente." },
  { id: "melhores", label: "Mais bem avaliados", apoio: "Negócio forte e movimentado: costuma investir mais e fechar mais de uma placa." },
] as const;

function Segmentado<T extends string>({
  id,
  valor,
  opcoes,
  onChange,
  rotulo,
}: {
  id: string;
  valor: T;
  opcoes: readonly { id: T; label: React.ReactNode }[];
  onChange: (v: T) => void;
  rotulo: string;
}) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="relative grid rounded-control bg-muted p-1" style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0,1fr))` }}>
      {opcoes.map((o) => {
        const ativo = o.id === valor;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => onChange(o.id)}
            className={cn(
              "relative flex h-9 items-center justify-center gap-1.5 rounded-[9px] px-2 text-13 font-medium transition-[color,transform] duration-150 active:scale-[0.96] coarse:h-11",
              ativo ? "text-foreground" : "text-muted-foreground hover-fine:text-foreground",
            )}
          >
            {ativo && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-[9px] bg-card shadow-hairline ring-1 ring-border"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PainelFiltros({
  filtros,
  onChange,
  onMontar,
  ocupado,
  textoBotao,
  desabilitado,
}: {
  filtros: Filtros;
  onChange: (f: Filtros) => void;
  onMontar: () => void;
  ocupado: boolean;
  textoBotao: string;
  desabilitado?: boolean;
}) {
  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => onChange({ ...filtros, [k]: v });
  const modo = MODOS.find((m) => m.id === filtros.modo)!;
  const iRaio = Math.max(0, RAIOS.indexOf(filtros.raio as (typeof RAIOS)[number]));

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onMontar();
      }}
    >
      <div className="grid gap-2">
        <label htmlFor="rota-nicho" className="text-12 font-medium text-muted-foreground">
          Nicho
        </label>
        <input
          id="rota-nicho"
          list="rota-nichos"
          value={filtros.nicho}
          onChange={(e) => set("nicho", e.target.value)}
          placeholder="Pizzaria, sorveteria, barbearia…"
          className={fieldClass}
          autoComplete="off"
        />
        <datalist id="rota-nichos">
          {NICHOS_RAPIDOS.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {NICHOS_RAPIDOS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={filtros.nicho === n}
              onClick={() => set("nicho", n)}
              className={cn(
                "h-8 shrink-0 rounded-full px-3 text-12 font-medium ring-1 transition-[background-color,color,transform] duration-150 active:scale-[0.96] coarse:h-10",
                filtros.nicho === n ? "bg-primary text-primary-foreground ring-primary" : "text-muted-foreground ring-border hover-fine:bg-muted hover-fine:text-foreground",
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-2">
        <Segmentado id="modo" rotulo="Ordenar por nota" valor={filtros.modo} opcoes={MODOS} onChange={(v) => set("modo", v)} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={modo.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="text-12 leading-relaxed text-muted-foreground"
          >
            {modo.apoio}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <label htmlFor="rota-raio" className="flex items-baseline justify-between text-12 font-medium text-muted-foreground">
            Raio <span className="font-mono text-foreground tabular">{formatarDistancia(filtros.raio)}</span>
          </label>
          <input
            id="rota-raio"
            type="range"
            min={0}
            max={RAIOS.length - 1}
            step={1}
            value={iRaio}
            onChange={(e) => set("raio", RAIOS[Number(e.target.value)])}
            aria-valuetext={formatarDistancia(filtros.raio)}
            className="h-9 accent-[var(--primary)]"
          />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="rota-min" className="text-12 font-medium text-muted-foreground">
            Pelo menos
          </label>
          <div className="flex items-center gap-2">
            <input
              id="rota-min"
              type="number"
              inputMode="numeric"
              min={0}
              max={500}
              value={filtros.minAvaliacoes}
              onChange={(e) => set("minAvaliacoes", Math.max(0, Math.min(500, Number(e.target.value) || 0)))}
              className={cn(fieldClass, "w-20 font-mono tabular")}
            />
            <span className="text-12 text-muted-foreground">avaliações</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <Segmentado
          id="transporte"
          rotulo="Modo"
          valor={filtros.transporte}
          onChange={(v) => set("transporte", v)}
          opcoes={[
            { id: "pe", label: (<><Footprints className="size-4" strokeWidth={1.75} /> A pé</>) },
            { id: "carro", label: (<><Car className="size-4" strokeWidth={1.75} /> Carro</>) },
          ]}
        />
        <label className="flex cursor-pointer items-center gap-2 text-13">
          <input type="checkbox" checked={filtros.soAbertos} onChange={(e) => set("soAbertos", e.target.checked)} className="size-4 accent-[var(--primary)]" />
          Aberto agora
        </label>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-13 text-muted-foreground">
        <input type="checkbox" checked={filtros.voltar} onChange={(e) => set("voltar", e.target.checked)} className="size-4 accent-[var(--primary)]" />
        Voltar ao ponto de partida no fim
      </label>

      <button
        type="submit"
        disabled={ocupado || desabilitado || filtros.nicho.trim().length < 2}
        className="relative flex h-11 items-center justify-center overflow-hidden rounded-control bg-primary px-4 text-14 font-medium text-primary-foreground shadow-hairline transition-[transform,opacity] duration-150 active:scale-[0.98] disabled:opacity-60"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={textoBotao}
            initial={{ opacity: 0, y: 10, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, filter: "blur(2px)" }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            {textoBotao}
          </motion.span>
        </AnimatePresence>
      </button>
    </form>
  );
}
