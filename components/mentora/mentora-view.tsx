"use client";

import * as React from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { ChevronDown, Copy, Dumbbell, Lightbulb, Mic, Shuffle, Star, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  ETAPAS,
  EVITAR,
  MOMENTOS,
  REGRAS_DE_OURO,
  SEGMENTOS,
  falaParaOuvir,
  falaPronta,
  montarFala,
  type Roteiro,
  type Tom,
  type Valores,
} from "@/lib/mentora";
import { ESTILOS } from "@/lib/mentora-estilos";
import { ROTEIRO_VISITA } from "@/lib/mentora-roteiro";
import type { GravacaoInfo } from "@/lib/data/mentora";
import { BotaoOuvir, Gravador, VozProvider, useTotalGravacoes, useVozIa } from "./voz";
import { formatRating } from "@/lib/format";
import { cn } from "@/lib/utils";

export type LeadMentora = { placeId: string; nome: string; segmento: string | null; rating: number | null; totalAvaliacoes: number | null };

const TOM: Record<Tom, { label: string; cls: string }> = {
  leve: { label: "Leve", cls: "bg-profit-soft text-profit" },
  curioso: { label: "Curioso", cls: "bg-accent text-accent-foreground" },
  direto: { label: "Direto", cls: "bg-pending-soft text-pending" },
};

const VAZIO: Valores = { estabelecimento: "", segmento: "", nota: "", avaliacoes: "", seuNome: "", cidade: "Limeira", vizinho: "", preco: "" };

/** Lê/grava no navegador sem quebrar quando o armazenamento está bloqueado. */
const ler = <T,>(k: string, padrao: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : padrao;
  } catch {
    return padrao;
  }
};
const gravar = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

export function MentoraView({ leads, gravacoes, vozIa }: { leads: LeadMentora[]; gravacoes: Record<string, GravacaoInfo>; vozIa: boolean }) {
  return (
    <VozProvider inicial={gravacoes} vozIa={vozIa}>
      <Mentora leads={leads} />
    </VozProvider>
  );
}

function Mentora({ leads }: { leads: LeadMentora[] }) {
  const reduce = useReducedMotion();
  const [valores, setValores] = React.useState<Valores>(VAZIO);
  const [etapa, setEtapa] = React.useState<string>(ETAPAS[0].id);
  const [favoritos, setFavoritos] = React.useState<string[]>([]);
  const [treino, setTreino] = React.useState<Roteiro[] | null>(null);

  // Seu nome, cidade e favoritos ficam neste aparelho.
  React.useEffect(() => {
    const salvo = ler<Partial<Valores>>("mentora-voce", {});
    setValores((v) => ({ ...v, seuNome: salvo.seuNome ?? "", cidade: salvo.cidade || "Limeira", preco: salvo.preco ?? "" }));
    setFavoritos(ler<string[]>("mentora-favoritos", []));
  }, []);

  const set = (k: keyof Valores, valor: string) =>
    setValores((v) => {
      const n = { ...v, [k]: valor };
      if (k === "seuNome" || k === "cidade" || k === "preco") gravar("mentora-voce", { seuNome: n.seuNome, cidade: n.cidade, preco: n.preco });
      return n;
    });

  const usarLead = (placeId: string) => {
    const l = leads.find((x) => x.placeId === placeId);
    if (!l) return setValores((v) => ({ ...v, estabelecimento: "", segmento: "", nota: "", avaliacoes: "" }));
    const seg = (l.segmento ?? "").toLowerCase();
    setValores((v) => ({
      ...v,
      estabelecimento: l.nome,
      segmento: SEGMENTOS.includes(seg) ? seg : seg || v.segmento,
      nota: l.rating != null ? formatRating(l.rating) : "",
      avaliacoes: l.totalAvaliacoes != null ? String(l.totalAvaliacoes) : "",
    }));
  };

  const alternarFavorito = (id: string) =>
    setFavoritos((f) => {
      const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
      gravar("mentora-favoritos", n);
      return n;
    });

  const todos = [...ETAPAS.flatMap((e) => e.roteiros), ...ESTILOS.flatMap((e) => e.roteiros)];
  const atual = etapa === "favoritos" ? null : ETAPAS.find((e) => e.id === etapa)!;
  const lista = atual ? atual.roteiros : todos.filter((r) => favoritos.includes(r.id));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
        <SuaVoz total={todos.length} />

        <RoteiroVisita valores={valores} onTreinar={() => setTreino(ROTEIRO_VISITA)} />

        {/* Regras de ouro */}
        <section aria-labelledby="regras" className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <h2 id="regras" className="flex items-center gap-2 text-16 font-semibold tracking-[-0.01em]">
            <Lightbulb className="size-4 text-primary" strokeWidth={1.75} /> Regras de ouro
          </h2>
          <ol className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
            {REGRAS_DE_OURO.map((r, i) => (
              <li key={r.titulo} className="surface toque w-[72%] shrink-0 snap-start p-4 sm:w-auto">
                <p className="font-mono text-11 text-primary tabular">{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-1 text-14 font-semibold">{r.titulo}</p>
                <p className="mt-1 text-12 leading-relaxed text-muted-foreground">{r.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <EstilosVendedor valores={valores} favoritos={favoritos} onFavorito={alternarFavorito} onTreinar={setTreino} />

        {/* Etapas */}
        <section aria-label="Roteiros" className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <div className="sticky top-16 z-10 -mx-4 bg-background/80 px-4 py-2 backdrop-blur-md md:-mx-8 md:px-8 lg:mx-0 lg:rounded-full lg:px-0 lg:py-0 lg:backdrop-blur-none">
            <LayoutGroup id="etapas-mentora">
              <div role="tablist" aria-label="Etapas da venda" className="flex gap-1 overflow-x-auto rounded-full bg-muted p-1 no-scrollbar">
                {[
                  ...ETAPAS.map((e) => [e.id, e.titulo] as const),
                  ["favoritos", `★ Favoritos${favoritos.length ? ` · ${favoritos.length}` : ""}`] as const,
                ].map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={etapa === k}
                    onClick={() => setEtapa(k)}
                    className={cn(
                      "relative h-9 shrink-0 rounded-full px-4 text-13 font-medium whitespace-nowrap outline-hidden focus-visible:ring-2 focus-visible:ring-ring coarse:h-11",
                      etapa === k ? "text-foreground" : "text-muted-foreground hover-fine:text-foreground",
                    )}
                  >
                    {etapa === k && (
                      <motion.span
                        layoutId="etapa-pill"
                        className="absolute inset-0 rounded-full bg-card shadow-hairline"
                        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <span className="relative">{l}</span>
                  </button>
                ))}
              </div>
            </LayoutGroup>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-13 text-muted-foreground">
              {atual ? atual.resumo : "Seus roteiros marcados com estrela, para revisar antes de sair de casa."}
            </p>
            {lista.length > 0 && (
              <Button variant="secondary" onClick={() => setTreino([...lista].sort(() => Math.random() - 0.5))}>
                <Dumbbell strokeWidth={1.5} /> Treinar {atual ? "esta etapa" : "favoritos"}
              </Button>
            )}
          </div>

          {lista.length === 0 ? (
            <div className="surface px-6 py-12 text-center">
              <p className="text-14 font-medium">Nenhum favorito ainda</p>
              <p className="mt-1 text-13 text-muted-foreground">Toque na estrela de um roteiro para guardar aqui.</p>
            </div>
          ) : (
            <ul className="grid gap-3">
              <AnimatePresence initial={false} mode="popLayout">
                {lista.map((r, i) => (
                  <motion.li
                    key={`${etapa}-${r.id}`}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 320, damping: 30, delay: Math.min(i, 6) * 0.03 }}
                  >
                    <CartaoRoteiro r={r} valores={valores} favorito={favoritos.includes(r.id)} onFavorito={() => alternarFavorito(r.id)} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>

        {/* Evite */}
        <section aria-labelledby="evite" className="surface p-5">
          <h2 id="evite" className="text-16 font-semibold tracking-[-0.01em]">
            Evite isto, faça assim
          </h2>
          <ul className="mt-3 divide-y divide-border">
            {EVITAR.map((e) => (
              <li key={e.frase} className="grid gap-1 py-3 sm:grid-cols-2 sm:gap-6">
                <p className="flex gap-2 text-13 text-subtle-foreground">
                  <X className="mt-0.5 size-4 shrink-0 text-cost" strokeWidth={1.75} /> {e.frase}
                </p>
                <p className="text-13">
                  <span className="text-profit">→ </span>
                  {falaPronta(e.troque, { ...valores, vizinho: valores.vizinho || "loja vizinha" })}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Personalizar */}
      <aside className="surface order-first grid gap-4 p-5 lg:sticky lg:top-24 lg:order-none">
        <div>
          <h2 className="text-16 font-semibold tracking-[-0.01em]">Para quem você vai falar?</h2>
          <p className="mt-1 text-12 text-muted-foreground">Os roteiros já aparecem com o nome, a nota e o momento certo de cada negócio.</p>
        </div>
        {leads.length > 0 && (
          <Field label="Puxar do funil" htmlFor="m-lead">
            <Select id="m-lead" defaultValue="" onChange={(e) => usarLead(e.target.value)}>
              <option value="">Escolha um lead…</option>
              {leads.map((l) => (
                <option key={l.placeId} value={l.placeId}>
                  {l.nome}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Nome do estabelecimento" htmlFor="m-est">
          <Input
            id="m-est"
            value={valores.estabelecimento}
            onChange={(e) => set("estabelecimento", e.target.value)}
            placeholder="Ex.: Cantina Bella"
            autoComplete="off"
          />
        </Field>
        <Field label="Tipo de negócio" htmlFor="m-seg">
          <Input
            id="m-seg"
            value={valores.segmento}
            onChange={(e) => set("segmento", e.target.value)}
            placeholder="Ex.: restaurante"
            list="m-segs"
            autoComplete="off"
          />
          <datalist id="m-segs">
            {SEGMENTOS.filter((s) => s !== "outro").map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nota no Google" htmlFor="m-nota">
            <Input id="m-nota" value={valores.nota} onChange={(e) => set("nota", e.target.value)} inputMode="decimal" placeholder="4,7" className="font-mono" />
          </Field>
          <Field label="Avaliações" htmlFor="m-av">
            <Input
              id="m-av"
              value={valores.avaliacoes}
              onChange={(e) => set("avaliacoes", e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              placeholder="38"
              className="font-mono"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Seu nome" htmlFor="m-nome">
            <Input id="m-nome" value={valores.seuNome} onChange={(e) => set("seuNome", e.target.value)} placeholder="Ex.: Gabriel" autoComplete="given-name" />
          </Field>
          <Field label="Cidade" htmlFor="m-cid">
            <Input id="m-cid" value={valores.cidade} onChange={(e) => set("cidade", e.target.value)} placeholder="Limeira" />
          </Field>
        </div>
        <Field label="Preço da placa (R$)" htmlFor="m-preco" hint="Entra nos roteiros dos estilos de vendedor.">
          <Input
            id="m-preco"
            value={valores.preco}
            onChange={(e) => set("preco", e.target.value.replace(/[^\d,]/g, ""))}
            inputMode="decimal"
            placeholder="80"
            className="font-mono"
          />
        </Field>
        <Field label="Cliente seu ali perto" htmlFor="m-viz" hint="Opcional, para a “prova do vizinho”.">
          <Input id="m-viz" value={valores.vizinho} onChange={(e) => set("vizinho", e.target.value)} placeholder="Ex.: Padaria Pão Nosso" autoComplete="off" />
        </Field>
        <div className="rounded-card bg-accent/50 p-3 text-12">
          <p className="font-medium text-accent-foreground">Melhor momento da placa</p>
          <p className="mt-0.5 text-subtle-foreground first-letter:uppercase">{MOMENTOS[valores.segmento.trim().toLowerCase()] ?? MOMENTOS.outro}.</p>
        </div>
      </aside>

      <Treino roteiros={treino} valores={valores} onFechar={() => setTreino(null)} />
    </div>
  );
}

const DICAS_VOZ = [
  "Grave em pé e sorrindo: sorriso se ouve na voz.",
  "Imagine o dono na sua frente, no balcão. Fale com ele, não leia.",
  "Faça uma pausa curta antes da pergunta e suba o tom no final dela.",
  "Troque palavras se quiser: o roteiro é um guia, a voz é sua.",
  "Grave duas ou três vezes, ouça a prévia e salve a que soar mais natural.",
];

/** A sua voz: o que é, quantos roteiros já têm gravação e dicas para gravar com sentimento. */
function SuaVoz({ total }: { total: number }) {
  const feitas = useTotalGravacoes();
  const vozIa = useVozIa();
  return (
    <section aria-labelledby="sua-voz" className="surface toque grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="grid content-start gap-2">
        <h2 id="sua-voz" className="flex items-center gap-2 text-16 font-semibold tracking-[-0.01em]">
          <Mic className="size-4 text-primary" strokeWidth={1.75} /> Voz da Mentora
        </h2>
        <p className="text-13 text-muted-foreground">
          O <span className="font-medium text-foreground">Ouvir</span> fala cada roteiro com sentimento: sobe o tom nas perguntas, anima nas saudações e respira
          entre as frases.{" "}
          {vozIa ? (
            <span className="text-foreground">Voz de IA realista ligada.</span>
          ) : (
            <>
              Para uma voz de IA ainda mais humana, ligue a ElevenLabs em <span className="font-medium text-foreground">Configurações</span>.
            </>
          )}{" "}
          Se preferir, grave a sua própria voz em qualquer roteiro.
        </p>
        <div className="mt-1 grid gap-1.5">
          <p className="font-mono text-12 tabular">
            <span className="text-20 font-semibold text-foreground">{feitas}</span>{" "}
            <span className="text-muted-foreground">de {total} roteiros com a sua voz gravada</span>
          </p>
          <span className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-primary transition-[width] duration-500"
              style={{ width: `${Math.min(100, (feitas / total) * 100)}%` }}
            />
          </span>
        </div>
      </div>
      <ul className="grid content-start gap-1.5">
        {DICAS_VOZ.map((d) => (
          <li key={d} className="flex gap-2 text-13">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
            {d}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Estilos de vendedor: escolha um jeito de abordar e veja comportamento + roteiros em ordem. */
function EstilosVendedor({
  valores,
  favoritos,
  onFavorito,
  onTreinar,
}: {
  valores: Valores;
  favoritos: string[];
  onFavorito: (id: string) => void;
  onTreinar: (rs: Roteiro[]) => void;
}) {
  const reduce = useReducedMotion();
  const [id, setId] = React.useState(ESTILOS[0].id);
  const e = ESTILOS.find((x) => x.id === id)!;
  return (
    <section aria-labelledby="estilos" className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div>
        <h2 id="estilos" className="flex items-center gap-2 text-16 font-semibold tracking-[-0.01em]">
          <UserRound className="size-4 text-primary" strokeWidth={1.75} /> Estilos de vendedor
        </h2>
        <p className="mt-1 max-w-xl text-13 text-muted-foreground">
          {ESTILOS.length} jeitos de abordar, tirados de vendedores reais de placa. Escolha o que combina com o lugar e com você.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Estilos de vendedor"
        className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {ESTILOS.map((x, i) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={id === x.id}
            onClick={() => setId(x.id)}
            className={cn(
              "flex h-10 shrink-0 snap-start items-center gap-2 rounded-full px-4 text-13 font-medium whitespace-nowrap ring-1 transition-colors duration-150 outline-hidden focus-visible:ring-2 focus-visible:ring-ring coarse:h-11",
              id === x.id
                ? "bg-primary text-primary-foreground ring-primary"
                : "text-muted-foreground ring-border hover-fine:bg-muted hover-fine:text-foreground",
            )}
          >
            <span className="font-mono text-11 opacity-70">{String(i + 1).padStart(2, "0")}</span>
            {x.nome}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={e.id}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="grid grid-cols-[minmax(0,1fr)] gap-3"
        >
          <div className="surface toque grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="grid content-start gap-2">
              <p className="text-20 leading-tight font-semibold tracking-[-0.015em]">{e.nome}</p>
              <p className="text-14 text-subtle-foreground">{e.lema}</p>
              <p className="text-12 text-muted-foreground">
                <span className="font-medium text-foreground">De onde vem: </span>
                {e.origem}
              </p>
              <p className="text-12 text-muted-foreground">
                <span className="font-medium text-foreground">Combina com: </span>
                {e.combina}
              </p>
            </div>
            <div className="grid content-start gap-2">
              <p className="font-mono text-11 tracking-[0.12em] text-primary uppercase">Como se comportar</p>
              <ul className="grid gap-1.5">
                {e.comportamento.map((c) => (
                  <li key={c} className="flex gap-2 text-13">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-13 text-muted-foreground">{e.roteiros.length} falas em ordem, da chegada à despedida.</p>
            <Button variant="secondary" onClick={() => onTreinar(e.roteiros)}>
              <Dumbbell strokeWidth={1.5} /> Treinar este estilo
            </Button>
          </div>

          <ol className="grid gap-3">
            {e.roteiros.map((r) => (
              <li key={r.id}>
                <CartaoRoteiro r={r} valores={valores} favorito={favoritos.includes(r.id)} onFavorito={() => onFavorito(r.id)} />
              </li>
            ))}
          </ol>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

/** O roteiro inteiro da visita, numa ordem só: do "bom dia" até a venda e o pós-venda. */
function RoteiroVisita({ valores, onTreinar }: { valores: Valores; onTreinar: () => void }) {
  const [aberto, setAberto] = React.useState<string | null>(ROTEIRO_VISITA[1].id);
  return (
    <section aria-labelledby="roteiro-visita" className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="roteiro-visita" className="text-16 font-semibold tracking-[-0.01em]">
            Roteiro da visita, do bom dia à venda
          </h2>
          <p className="mt-1 max-w-xl text-13 text-muted-foreground">
            {ROTEIRO_VISITA.length} passos na ordem. Cada um tem o que falar, o que conquistar antes de seguir e o que responder se o dono travar.
          </p>
        </div>
        <Button variant="secondary" onClick={onTreinar}>
          <Dumbbell strokeWidth={1.5} /> Treinar o roteiro
        </Button>
      </div>
      <ol className="grid gap-2">
        {ROTEIRO_VISITA.map((r, i) => {
          const novaFase = i === 0 || ROTEIRO_VISITA[i - 1].fase !== r.fase;
          const estaAberto = aberto === r.id;
          return (
            <li key={r.id} className="grid gap-2">
              {novaFase && <p className="eyebrow mt-2 text-primary">{r.fase}</p>}
              <div className={cn("surface grid gap-3 p-4 transition-shadow duration-200", estaAberto && "ring-1 ring-primary/40")}>
                <button type="button" onClick={() => setAberto(estaAberto ? null : r.id)} aria-expanded={estaAberto} className="flex items-start gap-3 text-left">
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full font-mono text-12 font-medium tabular", estaAberto ? "bg-primary text-primary-foreground" : "ring-1 ring-border")}>
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-14 font-semibold">{r.titulo}</span>
                    <span className="block text-12 text-muted-foreground">{r.objetivo}</span>
                  </span>
                  <ChevronDown className={cn("mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", estaAberto && "rotate-180")} strokeWidth={1.5} />
                </button>
                {estaAberto && (
                  <div className="grid gap-3 pl-10">
                    <p className="text-12 text-muted-foreground">{r.quando}</p>
                    <Fala r={r} valores={valores} />
                    <div className="flex flex-wrap items-center gap-2">
                      <BotaoOuvir roteiroId={r.id} texto={falaParaOuvir(r.fala, valores)} tom={r.tom} />
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(falaPronta(r.fala, valores));
                            toast.success("Fala copiada");
                          } catch {
                            toast.error("Não deu para copiar aqui.");
                          }
                        }}
                      >
                        <Copy strokeWidth={1.5} /> Copiar
                      </Button>
                    </div>
                    {r.seDisser && (
                      <div className="grid gap-2 rounded-card bg-muted/60 p-3">
                        <p className="text-12 font-medium">Se ele disser…</p>
                        <ul className="grid gap-2">
                          {r.seDisser.map((d) => (
                            <li key={d.disse} className="grid gap-0.5 text-13">
                              <span className="font-medium">“{d.disse}”</span>
                              <span className="text-subtle-foreground">{falaPronta(d.responda, valores)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p className="text-12 leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground">Por que funciona: </span>
                      {r.porque}
                    </p>
                    {i < ROTEIRO_VISITA.length - 1 && (
                      <Button size="sm" variant="secondary" className="justify-self-start" onClick={() => setAberto(ROTEIRO_VISITA[i + 1].id)}>
                        Próximo passo
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Fala({ r, valores, grande }: { r: Roteiro; valores: Valores; grande?: boolean }) {
  return (
    <blockquote className={cn("leading-relaxed text-foreground", grande ? "text-20 md:text-[22px]" : "text-16")}>
      “
      {montarFala(r.fala, valores).map((p, i) =>
        p.marcador ? (
          <span
            key={i}
            className={cn(p.preenchido ? "font-medium text-primary" : "rounded-[6px] bg-muted px-1 text-13 text-muted-foreground")}
            title={p.preenchido ? undefined : "Preencha ao lado para personalizar"}
          >
            {p.texto}
          </span>
        ) : (
          <React.Fragment key={i}>{p.texto}</React.Fragment>
        ),
      )}
      ”
    </blockquote>
  );
}

function CartaoRoteiro({ r, valores, favorito, onFavorito }: { r: Roteiro; valores: Valores; favorito: boolean; onFavorito: () => void }) {
  const [aberto, setAberto] = React.useState(false);
  const texto = falaPronta(r.fala, valores);
  const t = TOM[r.tom];
  return (
    <article className="surface toque grid gap-4 p-5">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-16 font-semibold tracking-[-0.01em]">{r.titulo}</h3>
            <span className={cn("rounded-full px-2 py-0.5 text-11 font-medium", t.cls)}>{t.label}</span>
          </div>
          <p className="mt-0.5 text-12 text-muted-foreground">{r.quando}</p>
        </div>
        <button
          type="button"
          onClick={onFavorito}
          aria-pressed={favorito}
          aria-label={favorito ? "Tirar dos favoritos" : "Guardar nos favoritos"}
          className="grid size-9 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-150 hover-fine:bg-muted active:scale-[0.9] coarse:size-11"
        >
          <Star className={cn("size-[18px] transition-colors", favorito ? "fill-pending text-pending" : "text-muted-foreground")} strokeWidth={1.75} />
        </button>
      </header>

      <Fala r={r} valores={valores} />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(texto);
              toast.success("Fala copiada");
            } catch {
              toast.error("Não deu para copiar aqui.");
            }
          }}
        >
          <Copy strokeWidth={1.5} /> Copiar
        </Button>
        <BotaoOuvir roteiroId={r.id} texto={falaParaOuvir(r.fala, valores)} tom={r.tom} />
        <Gravador roteiroId={r.id} />
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          className="ml-auto inline-flex h-8 items-center gap-1 rounded-full px-2 text-12 text-muted-foreground hover-fine:bg-muted hover-fine:text-foreground coarse:h-11"
        >
          Por que funciona
          <ChevronDown className={cn("size-3.5 transition-transform duration-200 motion-reduce:transition-none", aberto && "rotate-180")} strokeWidth={1.5} />
        </button>
      </div>
      {aberto && <p className="rounded-card bg-muted/60 p-3 text-13 leading-relaxed text-subtle-foreground">{r.porque}</p>}
    </article>
  );
}

/** Treino: um roteiro por vez, para falar em voz alta antes de sair. */
function Treino({ roteiros, valores, onFechar }: { roteiros: Roteiro[] | null; valores: Valores; onFechar: () => void }) {
  const [i, setI] = React.useState(0);
  const [mostrar, setMostrar] = React.useState(false);
  React.useEffect(() => {
    setI(0);
    setMostrar(false);
  }, [roteiros]);
  const r = roteiros?.[i];
  return (
    <Sheet
      open={!!roteiros}
      onOpenChange={(o) => !o && onFechar()}
      title="Treino"
      description="Leia em voz alta como se o dono estivesse na sua frente. Depois veja por que funciona."
      footer={
        roteiros && (
          <div className="flex w-full items-center justify-between gap-2">
            <span className="font-mono text-12 text-muted-foreground tabular">
              {i + 1} / {roteiros.length}
            </span>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setI(Math.floor(Math.random() * roteiros.length));
                  setMostrar(false);
                }}
              >
                <Shuffle strokeWidth={1.5} /> Sortear
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (i + 1 >= roteiros.length) return onFechar();
                  setI(i + 1);
                  setMostrar(false);
                }}
              >
                {i + 1 >= roteiros.length ? "Terminar" : "Próximo"}
              </Button>
            </div>
          </div>
        )
      }
    >
      {r && (
        <div className="grid gap-5">
          <div>
            <p className="eyebrow text-primary">{r.titulo}</p>
            <p className="mt-1 text-13 text-muted-foreground">{r.quando}</p>
          </div>
          <Fala r={r} valores={valores} grande />
          <div className="flex flex-wrap gap-2">
            <BotaoOuvir roteiroId={r.id} texto={falaParaOuvir(r.fala, valores)} tom={r.tom} size="md" variant="secondary" />
            <Gravador roteiroId={r.id} />
            {!mostrar && (
              <Button variant="ghost" onClick={() => setMostrar(true)}>
                <Lightbulb strokeWidth={1.5} /> Por que funciona
              </Button>
            )}
          </div>
          {mostrar && <p className="rounded-card bg-accent/50 p-4 text-14 leading-relaxed text-subtle-foreground">{r.porque}</p>}
        </div>
      )}
    </Sheet>
  );
}
