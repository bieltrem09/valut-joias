"use client";

import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";

type Altura = "recolhido" | "meio" | "aberto";
const RECOLHIDO_PX = 96;
const NAV_PX = 64;

/**
 * Gaveta do celular por cima do mapa: recolhida (96 px, só o resumo), meio (45%) e aberta (88%).
 * Arrasta pela alça; ao soltar, vai para a altura mais perto (com a velocidade do dedo) numa mola.
 * Muda a altura de verdade, então a lista rola até o fim em qualquer posição.
 */
export function BottomSheet({
  resumo,
  children,
  altura,
  onAltura,
}: {
  resumo: React.ReactNode;
  children: React.ReactNode;
  altura: Altura;
  onAltura: (a: Altura) => void;
}) {
  const reduce = useReducedMotion();
  const [vh, setVh] = React.useState(800);
  React.useEffect(() => {
    const medir = () => setVh(window.innerHeight);
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);
  const alturas: Record<Altura, number> = { recolhido: RECOLHIDO_PX, meio: vh * 0.45, aberto: vh * 0.88 - NAV_PX };
  const h = useMotionValue(alturas[altura]);
  const inicio = React.useRef(0);
  const arrastou = React.useRef(false);

  const ir = (a: Altura) => animate(h, alturas[a], reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 });
  React.useEffect(() => {
    const c = ir(altura);
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [altura, vh, reduce]);

  return (
    <motion.section
      aria-label="Rota e filtros"
      style={{ height: h }}
      className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 flex flex-col overflow-hidden rounded-t-[20px] bg-background shadow-pop ring-1 ring-border lg:hidden"
    >
      <motion.button
        type="button"
        onPanStart={() => {
          inicio.current = h.get();
          arrastou.current = true;
        }}
        onPan={(_, info) => h.set(Math.max(RECOLHIDO_PX, Math.min(alturas.aberto, inicio.current - info.offset.y)))}
        onPanEnd={(_, info) => {
          const projetada = h.get() - info.velocity.y * 0.2;
          const alvo = (Object.entries(alturas) as [Altura, number][]).reduce((a, b) => (Math.abs(b[1] - projetada) < Math.abs(a[1] - projetada) ? b : a))[0];
          if (alvo === altura) ir(alvo);
          else onAltura(alvo);
        }}
        onClick={() => {
          // Depois de arrastar, o navegador ainda dispara um clique: ignora esse.
          if (arrastou.current) return void (arrastou.current = false);
          onAltura(altura === "recolhido" ? "meio" : altura === "meio" ? "aberto" : "recolhido");
        }}
        className="grid shrink-0 touch-none gap-2 px-4 pb-2 pt-2.5 text-left"
        aria-label="Abrir ou recolher a lista"
        aria-expanded={altura !== "recolhido"}
      >
        <span className="mx-auto h-1 w-9 rounded-full bg-border" aria-hidden />
        {resumo}
      </motion.button>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">{children}</div>
    </motion.section>
  );
}

export type { Altura };
