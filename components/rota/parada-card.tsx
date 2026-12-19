"use client";

import * as React from "react";
import { motion, Reorder, useDragControls } from "motion/react";
import { Check, GripVertical, MessageCircle, Navigation, Phone, SkipForward } from "lucide-react";
import { Stars } from "@/components/clientes/stars";
import { CompanyAvatar } from "@/components/ui/company-avatar";
import { formatarDistancia, formatarDuracao } from "@/lib/rota/geo";
import type { ModoNota } from "@/lib/rota/ranking";
import { formatInt, formatRating } from "@/lib/format";
import { whatsappUrl } from "@/lib/prospeccao";
import type { ParadaRota } from "@/hooks/use-rota";
import { cn } from "@/lib/utils";

export type EstadoParada = "proxima" | "visitada" | "pulada" | "normal";

const acao =
  "inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-12 font-medium ring-1 ring-border transition-[background-color,transform] duration-150 active:scale-[0.96] hover-fine:bg-muted coarse:h-10";

function oportunidade(p: ParadaRota, modo: ModoNota) {
  if (p.rating == null) return null;
  const nota = formatRating(p.rating);
  if (modo === "melhorar") return p.rating < 4.3 ? `Nota ${nota}, espaço pra crescer` : `Nota ${nota}, pode chegar a 4,8`;
  return p.rating >= 4.5 ? `Nota ${nota}, negócio forte` : `Nota ${nota}, movimento bom`;
}

export function ParadaCard({
  parada: p,
  numero,
  estado,
  passando,
  selecionada,
  modo,
  transporte,
  onSelecionar,
  onRegistrar,
  onPular,
  ordenavel,
  indice,
}: {
  parada: ParadaRota;
  numero: number;
  estado: EstadoParada;
  passando: boolean;
  selecionada: boolean;
  modo: ModoNota;
  transporte: "pe" | "carro";
  onSelecionar: () => void;
  onRegistrar: () => void;
  onPular: () => void;
  ordenavel: boolean;
  indice: number;
}) {
  const controles = useDragControls();
  const ref = React.useRef<HTMLLIElement>(null);
  const zap = p.telefone ? whatsappUrl(p.telefone, `Oi! Tudo bem? Passei aí na frente da ${p.nome} hoje.`) : null;
  const feita = estado === "visitada" || estado === "pulada";
  const texto = oportunidade(p, modo);

  React.useEffect(() => {
    if (selecionada) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selecionada]);

  return (
    <Reorder.Item
      ref={ref}
      value={p.id}
      dragListener={false}
      dragControls={controles}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: feita ? 0.6 : 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: Math.min(indice, 10) * 0.035 }}
      className={cn(
        "surface relative grid gap-3 p-3 outline-hidden transition-[box-shadow] duration-200",
        selecionada && "ring-2 ring-ring",
        estado === "proxima" && "ring-1 ring-primary/50",
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onSelecionar}
          aria-label={`Parada ${numero}: ${p.nome}. Ver no mapa`}
          className={cn(
            "relative grid size-7 shrink-0 place-items-center rounded-full font-mono text-12 font-medium tabular transition-colors duration-200",
            estado === "proxima" ? "bg-primary text-primary-foreground" : feita ? "bg-muted text-muted-foreground" : "ring-1 ring-border",
          )}
        >
          {estado === "visitada" ? (
            <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
              <motion.path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.18 }} />
            </svg>
          ) : (
            numero
          )}
        </button>

        <CompanyAvatar nome={p.nome} categoria={p.categoria ?? ""} src={p.fotoUrl} className="size-14" rounded="rounded-[12px]" />

        <button type="button" onClick={onSelecionar} className="min-w-0 flex-1 text-left">
          <p className={cn("truncate text-14 font-semibold", feita && "line-through decoration-muted-foreground/60")}>{p.nome}</p>
          <p className="truncate text-12 text-muted-foreground">
            {[p.categoria, p.trecho && `${formatarDistancia(p.trecho.distanciaM)} · ${formatarDuracao(p.trecho.duracaoS)}${transporte === "pe" ? " a pé" : ""}`].filter(Boolean).join(" · ")}
          </p>
          {p.rating != null && (
            <span className="mt-1 flex items-center gap-1.5">
              <Stars value={p.rating} />
              <span className="font-mono text-12 font-medium tabular">{formatRating(p.rating)}</span>
              <span className="font-mono text-11 text-muted-foreground tabular">({formatInt(p.total ?? 0)})</span>
            </span>
          )}
        </button>

        {ordenavel && (
          <button
            type="button"
            aria-label={`Arrastar ${p.nome} para mudar a ordem`}
            onPointerDown={(e) => controles.start(e)}
            className="grid size-8 shrink-0 touch-none place-items-center rounded-[8px] text-muted-foreground hover-fine:bg-muted coarse:size-10"
          >
            <GripVertical className="size-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {passando && <span className="rounded-full bg-pending-soft px-2 py-0.5 text-11 font-medium">Você está passando aqui</span>}
        {texto && (
          <span className={cn("rounded-full px-2 py-0.5 text-11 font-medium", modo === "melhorar" ? "bg-cost-soft text-cost" : "bg-profit-soft text-profit")}>{texto}</span>
        )}
        {p.horario && (
          <span className="text-11 text-muted-foreground">
            {p.aberto === false ? "Fechado · " : p.aberto ? "Aberto · " : ""}
            {p.horario}
          </span>
        )}
        <span className="text-11 text-muted-foreground">#{p.posicaoNota} em nota</span>
      </div>

      {!feita && (
        <div className="flex flex-wrap gap-1.5">
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=${transporte === "pe" ? "walking" : "driving"}`} target="_blank" rel="noreferrer" className={acao}>
            <Navigation className="size-3.5" strokeWidth={1.75} /> Navegar
          </a>
          {p.telefone && (
            <a href={`tel:${p.telefone.replace(/[^\d+]/g, "")}`} className={acao}>
              <Phone className="size-3.5" strokeWidth={1.75} /> Ligar
            </a>
          )}
          {zap && (
            <a href={zap} target="_blank" rel="noreferrer" className={cn(acao, "text-profit")}>
              <MessageCircle className="size-3.5" strokeWidth={1.75} /> WhatsApp
            </a>
          )}
          <button type="button" onClick={onRegistrar} className={cn(acao, "bg-primary text-primary-foreground ring-primary hover-fine:bg-primary/90")}>
            <Check className="size-3.5" strokeWidth={2} /> Registrar visita
          </button>
          <button type="button" onClick={onPular} className={cn(acao, "ring-0 text-muted-foreground")} aria-label={`Pular ${p.nome}`}>
            <SkipForward className="size-3.5" strokeWidth={1.75} /> Pular
          </button>
        </div>
      )}
    </Reorder.Item>
  );
}
