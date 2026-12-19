"use client";

import { useEffect, useMemo } from "react";

/**
 * Proteção contra cópia nos painéis de assinantes.
 *
 * O navegador não deixa um site proibir print ou gravação de tela (isso é do
 * sistema do celular/computador). O que dá para fazer, e é feito aqui:
 * - marca d'água com o nome e o e-mail do assinante por cima de tudo, para
 *   qualquer print ou gravação mostrar de quem vazou;
 * - a tela fica escondida quando a janela perde o foco (recorte do Windows,
 *   troca de app, miniatura do celular) e ao apertar Print Screen ou os atalhos
 *   de captura;
 * - impressão sai em branco; sem botão direito, sem copiar, sem arrastar,
 *   sem selecionar texto (campos de formulário continuam funcionando);
 * - atalhos de salvar página, ver código e ferramentas do desenvolvedor
 *   não fazem nada.
 */
export function ProtecaoTela({ nome, email }: { nome: string | null; email: string | null }) {
  const marca = useMemo(() => {
    const texto = [nome, email].filter(Boolean).join(" · ") || "Basik7";
    const seguro = texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="200">` +
      `<text x="170" y="100" text-anchor="middle" font-family="sans-serif" font-size="14" ` +
      `fill="#888" transform="rotate(-24 170 100)">${seguro}</text></svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  }, [nome, email]);

  useEffect(() => {
    const raiz = document.documentElement;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const esconder = (ms?: number) => {
      raiz.classList.add("protecao-oculto");
      clearTimeout(timer);
      if (ms) timer = setTimeout(() => raiz.classList.remove("protecao-oculto"), ms);
    };
    const mostrar = () => {
      clearTimeout(timer);
      raiz.classList.remove("protecao-oculto");
    };

    const ehCampo = (alvo: EventTarget | null) =>
      alvo instanceof HTMLElement && !!alvo.closest("input, textarea, select, [contenteditable='true']");

    const bloquear = (e: Event) => {
      if (!ehCampo(e.target)) e.preventDefault();
    };

    const limparAreaDeTransferencia = () => {
      try {
        void navigator.clipboard?.writeText("");
      } catch {
        /* sem permissão: tudo bem */
      }
    };

    const teclaDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;

      if (k === "printscreen") {
        esconder(2500);
        limparAreaDeTransferencia();
        return;
      }
      // Win+Shift+S (recorte do Windows) e Cmd+Shift+3/4/5 (Mac).
      if (e.metaKey && e.shiftKey) {
        esconder(3000);
        return;
      }
      if (
        k === "f12" ||
        (ctrl && ["p", "s", "u"].includes(k)) ||
        (ctrl && e.shiftKey && ["i", "j", "c", "k"].includes(k)) ||
        (ctrl && e.altKey && ["i", "j", "c", "u"].includes(k))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const teclaUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "printscreen") {
        limparAreaDeTransferencia();
        esconder(2500);
      }
    };

    const visibilidade = () => (document.hidden ? esconder() : mostrar());
    const perdeuFoco = () => esconder();
    const ganhouFoco = () => mostrar();
    const antesDeImprimir = () => esconder();
    const depoisDeImprimir = () => mostrar();

    document.addEventListener("contextmenu", bloquear);
    document.addEventListener("copy", bloquear);
    document.addEventListener("cut", bloquear);
    document.addEventListener("dragstart", bloquear);
    document.addEventListener("selectstart", bloquear);
    document.addEventListener("keydown", teclaDown, true);
    document.addEventListener("keyup", teclaUp, true);
    document.addEventListener("visibilitychange", visibilidade);
    window.addEventListener("blur", perdeuFoco);
    window.addEventListener("focus", ganhouFoco);
    window.addEventListener("beforeprint", antesDeImprimir);
    window.addEventListener("afterprint", depoisDeImprimir);

    return () => {
      clearTimeout(timer);
      raiz.classList.remove("protecao-oculto");
      document.removeEventListener("contextmenu", bloquear);
      document.removeEventListener("copy", bloquear);
      document.removeEventListener("cut", bloquear);
      document.removeEventListener("dragstart", bloquear);
      document.removeEventListener("selectstart", bloquear);
      document.removeEventListener("keydown", teclaDown, true);
      document.removeEventListener("keyup", teclaUp, true);
      document.removeEventListener("visibilitychange", visibilidade);
      window.removeEventListener("blur", perdeuFoco);
      window.removeEventListener("focus", ganhouFoco);
      window.removeEventListener("beforeprint", antesDeImprimir);
      window.removeEventListener("afterprint", depoisDeImprimir);
    };
  }, []);

  return (
    <>
      <style>{`
        body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
        input, textarea, select, [contenteditable="true"] { -webkit-user-select: text; user-select: text; -webkit-touch-callout: default; }
        img, svg, video, canvas { -webkit-user-drag: none; }
        .protecao-aviso { display: none; }
        html.protecao-oculto body > *:not(.protecao-aviso) { visibility: hidden !important; }
        html.protecao-oculto .protecao-aviso { display: flex; }
        @media print {
          body > *:not(.protecao-aviso) { display: none !important; }
          .protecao-aviso { display: flex !important; }
        }
      `}</style>
      <div
        aria-hidden="true"
        className="protecao-marca"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 2147483646,
          pointerEvents: "none",
          backgroundImage: marca,
          backgroundRepeat: "repeat",
          opacity: 0.13,
        }}
      />
      <div
        className="protecao-aviso"
        role="status"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 2147483647,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          textAlign: "center",
          background: "#0a0814",
          color: "#fff",
          fontSize: 15,
        }}
      >
        Conteúdo protegido do Basik7. Volte para a janela para continuar.
      </div>
    </>
  );
}
