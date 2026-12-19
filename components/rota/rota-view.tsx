"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Crosshair, LocateFixed, MapPinned, RotateCcw, Shuffle, WifiOff } from "lucide-react";
import { usePosicaoAtual, type Posicao } from "@/hooks/use-posicao-atual";
import { useRota, type ParadaRota } from "@/hooks/use-rota";
import { comprimentoM, distanciaM, formatarDistancia, type Ponto } from "@/lib/rota/geo";
import { CENTRO_DEMO } from "@/lib/rota/seed-demo";
import { RAIOS } from "@/lib/rota/tipos";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PainelFiltros } from "./painel-filtros";
import { ListaParadas } from "./lista-paradas";
import { ResumoRota, resumoTexto } from "./resumo-rota";
import { BottomSheet, type Altura } from "./bottom-sheet";
import { RegistrarVisitaSheet } from "./registrar-visita-sheet";

const MapaRota = dynamic(() => import("./mapa-rota"), { ssr: false, loading: () => <div className="size-full animate-pulse bg-muted motion-reduce:animate-none" /> });

type Fonte = { tipo: "gps" } | { tipo: "manual"; ponto: Ponto } | { tipo: "demo" };

function useDesktop() {
  const [d, setD] = React.useState<boolean | null>(null);
  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const f = () => setD(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  return d;
}

function useOnline() {
  const [on, setOn] = React.useState(true);
  React.useEffect(() => {
    const f = () => setOn(navigator.onLine);
    f();
    addEventListener("online", f);
    addEventListener("offline", f);
    return () => {
      removeEventListener("online", f);
      removeEventListener("offline", f);
    };
  }, []);
  return on;
}

/** Modo demonstração: a posição anda sozinha pelo trajeto (mais rápido que a pé, para ver o app reagir). */
function usePosicaoDemo(ativo: boolean, linha: Ponto[]) {
  const [pos, setPos] = React.useState<Posicao | null>(null);
  const andado = React.useRef(0);
  const chave = linha.length ? `${linha.length}:${linha[0].lat}` : "";
  React.useEffect(() => {
    if (!ativo) return;
    andado.current = 0;
    setPos({ ...CENTRO_DEMO, precisao: 12, heading: null, speed: 0, timestamp: Date.now() });
    if (linha.length < 2) return;
    const total = comprimentoM(linha);
    const t = window.setInterval(() => {
      andado.current = Math.min(total, andado.current + 30);
      let resta = andado.current;
      for (let i = 1; i < linha.length; i++) {
        const d = distanciaM(linha[i - 1], linha[i]);
        if (resta <= d) {
          const k = d ? resta / d : 0;
          const a = linha[i - 1];
          const b = linha[i];
          const heading = (Math.atan2(b.lng - a.lng, b.lat - a.lat) * 180) / Math.PI;
          setPos({ lat: a.lat + (b.lat - a.lat) * k, lng: a.lng + (b.lng - a.lng) * k, precisao: 12, heading, speed: 1.4, timestamp: Date.now() });
          return;
        }
        resta -= d;
      }
    }, 2000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo, chave]);
  return pos;
}

export function RotaView({ ticketMedio }: { ticketMedio: number }) {
  const [fonte, setFonte] = React.useState<Fonte | null>(null);
  const gps = usePosicaoAtual(fonte?.tipo === "gps");
  const desktop = useDesktop();
  const online = useOnline();
  const [linhaDemo, setLinhaDemo] = React.useState<Ponto[]>([]);
  const posDemo = usePosicaoDemo(fonte?.tipo === "demo", linhaDemo);
  const posicao: Posicao | null =
    fonte?.tipo === "gps" ? gps.posicao : fonte?.tipo === "demo" ? posDemo : fonte?.tipo === "manual" ? { ...fonte.ponto, precisao: 30, heading: null, speed: null, timestamp: 0 } : null;

  const r = useRota(posicao);
  const [selecionada, setSelecionada] = React.useState<string | null>(null);
  const [seguir, setSeguir] = React.useState(true);
  const [registrando, setRegistrando] = React.useState<ParadaRota | null>(null);
  const [altura, setAltura] = React.useState<Altura>("meio");

  // Já tinha dado permissão antes? Liga o GPS direto. Rota salva em modo demonstração volta em demonstração.
  React.useEffect(() => {
    if (fonte) return;
    if (r.rota?.demo) return setFonte({ tipo: "demo" });
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((s) => s.state === "granted" && setFonte({ tipo: "gps" }))
      .catch(() => {});
  }, [r.rota?.demo, fonte]);

  React.useEffect(() => {
    if (fonte?.tipo === "demo") setLinhaDemo(r.rota?.linha ?? []);
  }, [fonte, r.rota?.linha]);

  const ocupado = r.status === "buscando" || r.status === "calculando";
  const montar = () => {
    if (fonte?.tipo === "demo") return r.montar(CENTRO_DEMO, true).then(() => setSeguir(false));
    if (!posicao) return void toast.error("Ainda estou procurando sua localização. Espere alguns segundos.");
    // Com a rota nova, mostra ela inteira; "Centralizar em mim" volta a seguir você.
    r.montar(posicao, false).then(() => {
      setSeguir(false);
      setAltura("meio");
    });
  };

  const paradas = r.rota?.paradas ?? [];
  const restantes = paradas.filter((p) => !r.feitas.has(p.id)).length;
  const gpsFraco = fonte?.tipo === "gps" && (gps.posicao?.precisao ?? 0) > 100;
  const precisaLocal = !fonte || (fonte.tipo === "gps" && (gps.estado === "negada" || gps.estado === "indisponivel" || gps.estado === "erro"));

  const textoBotao = r.status === "buscando" ? "Buscando…" : r.status === "calculando" ? "Calculando…" : r.rota ? "Montar de novo" : "Montar rota";
  const resumoLinha = r.rota && restantes ? resumoTexto(restantes, r.faltam.distanciaM, r.faltam.duracaoS, r.filtros.transporte) : null;

  const conteudo = (
    <div className="grid gap-5">
      {precisaLocal ? (
        <SemLocalizacao
          negada={fonte?.tipo === "gps" && gps.estado === "negada"}
          onPermitir={() => setFonte({ tipo: "gps" })}
          onEndereco={(ponto) => setFonte({ tipo: "manual", ponto })}
          onDemo={() => setFonte({ tipo: "demo" })}
        />
      ) : (
        <PainelFiltros filtros={r.filtros} onChange={r.setFiltros} onMontar={montar} ocupado={ocupado || !online} textoBotao={online ? textoBotao : "Sem internet"} desabilitado={!posicao && fonte?.tipo === "gps"} />
      )}

      {fonte?.tipo === "gps" && gps.estado === "pedindo" && !gps.posicao && <p className="text-12 text-muted-foreground">Procurando sua localização…</p>}

      {!precisaLocal && fonte?.tipo !== "demo" && (
        <details className="group text-13">
          <summary className="cursor-pointer list-none text-muted-foreground underline decoration-border underline-offset-4 hover-fine:text-foreground">
            {fonte?.tipo === "manual" ? "Partir de outro endereço" : "A localização está errada? Partir de um endereço"}
          </summary>
          <div className="mt-2 grid gap-2">
            <FormEndereco onEndereco={(ponto) => setFonte({ tipo: "manual", ponto })} />
            {fonte?.tipo === "manual" && (
              <button type="button" onClick={() => setFonte({ tipo: "gps" })} className="justify-self-start text-12 text-primary underline underline-offset-4">
                Voltar a usar o GPS
              </button>
            )}
          </div>
        </details>
      )}

      {ocupado && !r.rota && <ListaCarregando />}

      {r.status === "vazio" && (
        <Vazio
          nicho={r.filtros.nicho}
          raio={r.filtros.raio}
          min={r.filtros.minAvaliacoes}
          soAbertos={r.filtros.soAbertos}
          precisao={fonte?.tipo === "gps" ? (gps.posicao?.precisao ?? null) : null}
          onAjuste={(f) => {
            r.setFiltros({ ...r.filtros, ...f });
          }}
        />
      )}

      {r.rota && paradas.length > 0 && (
        <section aria-labelledby="rota-paradas" className="grid gap-3">
          <ResumoRota paradas={restantes} distanciaM={r.faltam.distanciaM} duracaoS={r.faltam.duracaoS} ticketMedio={ticketMedio} transporte={r.filtros.transporte} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="rota-paradas" className="text-14 font-semibold">
              {paradas.length < 10 ? `${paradas.length} ${paradas.length === 1 ? "lugar encontrado" : "lugares encontrados"}` : "10 paradas, na ordem certa"}
            </h2>
            <div className="flex gap-1.5">
              {r.rota.ordemManual && (
                <Button size="sm" variant="ghost" onClick={r.reotimizar}>
                  <Shuffle strokeWidth={1.5} /> Reotimizar
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  r.nova();
                  if (fonte?.tipo === "demo") setFonte(null);
                }}
              >
                <RotateCcw strokeWidth={1.5} /> Nova rota
              </Button>
            </div>
          </div>
          {r.rota.fonte === "reta" && <p className="text-12 text-muted-foreground">O roteador de ruas não respondeu: distâncias estimadas em linha reta.</p>}
          <ListaParadas
            paradas={paradas}
            proximaId={r.proxima?.id ?? null}
            visitadas={r.rota.visitadas}
            puladas={r.rota.puladas}
            passando={r.passando}
            selecionada={selecionada}
            modo={r.filtros.modo}
            transporte={r.filtros.transporte}
            onSelecionar={(id) => {
              setSelecionada(id);
              setSeguir(false);
            }}
            onRegistrar={setRegistrando}
            onPular={r.pular}
            onReordenar={r.reordenar}
          />
          {!restantes && <p className="text-13 text-muted-foreground">Rota concluída. Monte outra quando quiser.</p>}
        </section>
      )}

      <p className="text-11 text-muted-foreground">Dados: Google. Trajeto: OpenStreetMap.</p>
    </div>
  );

  const mapa = (
    <div className="relative size-full">
      <MapaRota
        posicao={posicao}
        paradas={paradas}
        linha={r.rota?.linha ?? []}
        proximaId={r.proxima?.id ?? null}
        feitas={r.feitas}
        visitadas={r.rota?.visitadas ?? []}
        passando={r.passando}
        selecionada={selecionada}
        onSelecionar={(id) => {
          setSelecionada(id);
          setSeguir(false);
          if (!desktop && altura === "recolhido") setAltura("meio");
        }}
        seguir={seguir}
        onParouDeSeguir={() => setSeguir(false)}
        folga={desktop ? { esquerda: 0, baixo: 0 } : { esquerda: 0, baixo: altura === "recolhido" ? 96 : typeof window === "undefined" ? 360 : window.innerHeight * 0.45 }}
      />
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] grid justify-items-start gap-2">
        {r.rota?.demo && <Aviso>Modo demonstração</Aviso>}
        {!online && (
          <Aviso tom="pending">
            <WifiOff className="size-3.5" strokeWidth={1.75} /> Sem internet: a rota fica, o recálculo espera.
          </Aviso>
        )}
        {gpsFraco && <Aviso tom="pending">Sinal de GPS fraco, a rota pode errar.</Aviso>}
        <AnimatePresence>
          {r.proxima && (
            <motion.p
              key={r.proxima.id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-auto max-w-full truncate rounded-full bg-card/95 px-3 py-1.5 text-12 shadow-pop ring-1 ring-border backdrop-blur"
              aria-live="polite"
            >
              Próxima: <span className="font-medium">{r.proxima.nome}</span>, a <span className="font-mono tabular">{formatarDistancia(r.faltam.ateProximaM)}</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {posicao && !seguir && (
        <button
          type="button"
          onClick={() => setSeguir(true)}
          className={cn(
            "absolute right-3 z-[500] flex h-10 items-center gap-2 rounded-full bg-card px-3.5 text-13 font-medium shadow-pop ring-1 ring-border transition-transform duration-150 active:scale-[0.96]",
            desktop ? "bottom-6" : altura === "recolhido" ? "bottom-[112px]" : "bottom-[calc(45%+16px)]",
          )}
        >
          <LocateFixed className="size-4" strokeWidth={1.75} /> Centralizar em mim
        </button>
      )}
    </div>
  );

  if (desktop === null) return <div className="h-[60dvh] animate-pulse rounded-[20px] bg-muted motion-reduce:animate-none" />;

  return (
    <>
      {desktop ? (
        <div className="grid h-[calc(100dvh-10rem)] min-h-[560px] grid-cols-[420px_minmax(0,1fr)] gap-6">
          <div className="no-scrollbar min-h-0 overflow-y-auto pr-1">{conteudo}</div>
          <div className="min-h-0 overflow-hidden rounded-[20px] ring-1 ring-border">{mapa}</div>
        </div>
      ) : (
        <>
          <div className="fixed inset-x-0 top-16 bottom-[calc(64px+env(safe-area-inset-bottom))] z-10">{mapa}</div>
          <BottomSheet
            altura={altura}
            onAltura={setAltura}
            resumo={
              <span className="block truncate text-14 font-medium">
                {resumoLinha ?? (r.status === "buscando" ? "Buscando…" : r.status === "calculando" ? "Calculando…" : "Os melhores alvos perto de você, na ordem certa.")}
              </span>
            }
          >
            {conteudo}
          </BottomSheet>
        </>
      )}
      <RegistrarVisitaSheet parada={registrando} onClose={() => setRegistrando(null)} onRegistrada={r.marcarVisitada} />
    </>
  );
}

function Aviso({ children, tom }: { children: React.ReactNode; tom?: "pending" }) {
  return (
    <span
      className={cn(
        "pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-12 font-medium shadow-pop ring-1 backdrop-blur",
        tom === "pending" ? "bg-pending-soft text-foreground ring-pending/40" : "bg-card/95 ring-border",
      )}
    >
      {children}
    </span>
  );
}

function ListaCarregando() {
  return (
    <div className="grid gap-2" aria-busy="true" aria-label="Buscando estabelecimentos">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="surface flex items-start gap-3 p-3">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-14 rounded-[12px]" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Vazio({
  nicho,
  raio,
  min,
  soAbertos,
  precisao,
  onAjuste,
}: {
  nicho: string;
  raio: number;
  min: number;
  soAbertos: boolean;
  precisao: number | null;
  onAjuste: (f: Partial<{ raio: number; minAvaliacoes: number; soAbertos: boolean }>) => void }) {
  const maior = RAIOS.find((x) => x > raio);
  return (
    <div className="surface grid gap-3 p-5">
      <p className="text-14 font-medium">
        Nada {soAbertos ? "aberto " : ""}por aqui com “{nicho}” {min ? `e ${min}+ avaliações` : ""}.
      </p>
      <p className="text-13 text-muted-foreground">Aumente o raio ou tente outro nicho. Depois toque em Montar rota de novo.</p>
      {precisao != null && precisao > 100 && (
        <p className="text-13 text-muted-foreground">
          Sua localização está imprecisa (cerca de {formatarDistancia(precisao)}), então a busca pode ter sido feita no lugar errado. No celular, ligue o GPS
          (localização precisa) ou use “Digitar endereço”.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {maior && (
          <Button size="sm" onClick={() => onAjuste({ raio: maior })}>
            Raio de {formatarDistancia(maior)}
          </Button>
        )}
        {min > 0 && (
          <Button size="sm" onClick={() => onAjuste({ minAvaliacoes: Math.max(0, Math.floor(min / 2)) })}>
            Aceitar {Math.max(0, Math.floor(min / 2))}+ avaliações
          </Button>
        )}
        {soAbertos && (
          <Button size="sm" onClick={() => onAjuste({ soAbertos: false })}>
            Incluir fechados
          </Button>
        )}
      </div>
    </div>
  );
}

function SemLocalizacao({ negada, onPermitir, onEndereco, onDemo }: { negada: boolean; onPermitir: () => void; onEndereco: (p: Ponto) => void; onDemo: () => void }) {
  const [aberto, setAberto] = React.useState(negada);
  return (
    <div className="surface grid gap-4 p-5">
      <svg viewBox="0 0 120 48" className="h-12 w-28 text-primary" aria-hidden>
        <path d="M4 40 C 28 40, 30 10, 56 12 S 92 38, 116 8" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
        <circle cx="4" cy="40" r="4" fill="currentColor" />
        <circle cx="56" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="116" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <div className="grid gap-1">
        <p className="text-16 font-semibold tracking-[-0.01em]">Precisamos da sua localização para montar a rota</p>
        <p className="text-13 text-muted-foreground">
          {negada
            ? "A permissão foi negada. No Chrome, toque no cadeado ao lado do endereço, em Permissões, e libere a Localização. Ou digite um endereço."
            : "Ela fica só no seu celular e serve para achar os comércios perto e acompanhar você no caminho."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {!negada && (
          <Button variant="primary" onClick={onPermitir}>
            <Crosshair strokeWidth={1.75} /> Permitir
          </Button>
        )}
        <Button onClick={() => setAberto(true)}>
          <MapPinned strokeWidth={1.75} /> Digitar endereço
        </Button>
        <Button variant="ghost" onClick={onDemo}>
          Ver demonstração
        </Button>
      </div>
      {aberto && <FormEndereco onEndereco={onEndereco} />}
    </div>
  );
}


function FormEndereco({ onEndereco }: { onEndereco: (p: Ponto) => void }) {
  const [endereco, setEndereco] = React.useState("");
  const [buscando, setBuscando] = React.useState(false);
  return (
    <form
      className="flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBuscando(true);
        try {
          const res = await fetch("/api/rota/endereco", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ endereco }) });
          const j = (await res.json()) as { lat?: number; lng?: number; erro?: string };
          if (!res.ok || j.lat == null || j.lng == null) throw new Error(j.erro ?? "Não achei esse endereço.");
          onEndereco({ lat: j.lat, lng: j.lng });
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBuscando(false);
        }
      }}
    >
      <input
        aria-label="Endereço de partida"
        value={endereco}
        onChange={(e) => setEndereco(e.target.value)}
        placeholder="Rua Boa Morte, 100, Limeira"
        className={cn(fieldClass, "flex-1")}
        autoFocus
      />
      <Button type="submit" variant="primary" disabled={buscando || endereco.trim().length < 4}>
        {buscando ? "Buscando…" : "Usar"}
      </Button>
    </form>
  );
}
