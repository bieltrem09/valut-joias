"use client";

import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, Copy, CreditCard, MessageCircle, QrCode } from "lucide-react";
import { gerarPixAssinatura } from "@/app/assinar/actions";
import { Field, Input } from "@/components/ui/input";
import { formatBRL } from "@/lib/format";
import { cn } from "@/lib/utils";

type Forma = "pix" | "cartao";

export function Checkout({ preco, temPix, linkCartao, whatsapp }: { preco: number; temPix: boolean; linkCartao: string | null; whatsapp: string | null }) {
  const [forma, setForma] = React.useState<Forma>("pix");
  const [nome, setNome] = React.useState("");
  const [celular, setCelular] = React.useState("");
  const [negocio, setNegocio] = React.useState("");
  const [pix, setPix] = React.useState<{ codigo: string; qr: string } | null>(null);
  const [gerando, start] = React.useTransition();

  const mensagem = (extra: string) =>
    `Oi! Quero assinar o Basik7. ${extra}\nNome: ${nome || "-"}\nWhatsApp: ${celular || "-"}${negocio ? `\nNegócio: ${negocio}` : ""}`;
  const zap = (extra: string) => (whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensagem(extra))}` : null);

  return (
    <section aria-labelledby="pagar" className="surface grid content-start gap-6 p-6 md:p-8">
      <div className="grid gap-3">
        <h2 id="pagar" className="text-14 font-medium text-muted-foreground">
          Como você prefere pagar?
        </h2>
        <div role="radiogroup" className="grid grid-cols-2 gap-3">
          {(
            [
              { id: "pix", titulo: "Pix mensal", sub: "Um Pix a cada mês", icone: QrCode },
              { id: "cartao", titulo: "Cartão", sub: "Renovação automática", icone: CreditCard },
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={forma === o.id}
              onClick={() => setForma(o.id)}
              className={cn(
                "flex items-center gap-3 rounded-card p-3.5 text-left ring-1 transition-[box-shadow,background-color] duration-150 active:scale-[0.99]",
                forma === o.id ? "bg-primary/10 ring-2 ring-primary" : "ring-border hover-fine:bg-muted",
              )}
            >
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-[12px]", forma === o.id ? "bg-primary text-primary-foreground" : "bg-muted")}>
                <o.icone className="size-5" strokeWidth={1.75} />
              </span>
              <span className="min-w-0">
                <span className="block text-14 font-semibold">{o.titulo}</span>
                <span className="block truncate text-12 text-muted-foreground">{o.sub}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 rounded-card p-4 ring-1 ring-border">
        <Field label="Nome completo" htmlFor="ck-nome">
          <Input id="ck-nome" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" placeholder="Seu nome" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Celular com DDD" htmlFor="ck-cel">
            <Input id="ck-cel" type="tel" inputMode="tel" value={celular} onChange={(e) => setCelular(e.target.value)} autoComplete="tel" placeholder="(19) 99999-9999" />
          </Field>
          <Field label="Nome do seu negócio (opcional)" htmlFor="ck-neg">
            <Input id="ck-neg" value={negocio} onChange={(e) => setNegocio(e.target.value)} placeholder="Placas Fulano" />
          </Field>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <div>
          <p className="text-11 font-semibold tracking-[0.12em] text-muted-foreground uppercase">Assinatura mensal</p>
          <p className="font-mono text-28 font-medium tracking-[-0.02em] tabular">
            {formatBRL(preco)} <span className="font-sans text-13 font-normal text-muted-foreground">/ mês</span>
          </p>
        </div>
        <p className="max-w-xs text-12 leading-relaxed text-muted-foreground">
          {forma === "pix"
            ? "Pague este Pix para liberar um mês. Perto do vencimento você recebe o próximo; sem pagamento, o acesso encerra no fim do mês já pago."
            : "No cartão, a assinatura renova sozinha todo mês até você cancelar."}
        </p>
      </div>

      {forma === "pix" ? (
        pix ? (
          <div className="grid gap-4 rounded-card bg-muted/50 p-4 ring-1 ring-border">
            <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-center">
              <div className="mx-auto w-[180px] rounded-[12px] bg-white p-2" aria-label="QR code do Pix" dangerouslySetInnerHTML={{ __html: pix.qr }} />
              <div className="grid gap-2">
                <p className="text-14 font-semibold">Pix de {formatBRL(preco)} gerado</p>
                <p className="text-12 text-muted-foreground">Aponte a câmera do app do banco para o QR code, ou copie o código e cole em Pix copia e cola.</p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(pix.codigo);
                      toast.success("Código Pix copiado");
                    } catch {
                      toast.error("Não deu para copiar. Selecione o código abaixo.");
                    }
                  }}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-control bg-primary px-4 text-14 font-medium text-primary-foreground"
                >
                  <Copy className="size-4" strokeWidth={1.75} /> Copiar código Pix
                </button>
              </div>
            </div>
            <p className="break-all rounded-[10px] bg-background p-2.5 font-mono text-11 text-muted-foreground select-all">{pix.codigo}</p>
            {zap("Já paguei o Pix, segue o comprovante.") && (
              <a href={zap("Já paguei o Pix, segue o comprovante.")!} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-control text-14 font-medium text-profit ring-1 ring-border hover-fine:bg-muted">
                <MessageCircle className="size-4" strokeWidth={1.75} /> Já paguei: enviar comprovante
              </a>
            )}
          </div>
        ) : (
          <button
            type="button"
            disabled={gerando}
            onClick={() =>
              start(async () => {
                if (!temPix) {
                  const link = zap("Quero pagar por Pix.");
                  if (link) window.open(link, "_blank", "noopener");
                  else toast.error("O Pix ainda não foi configurado.");
                  return;
                }
                const r = await gerarPixAssinatura({ nome, negocio });
                if (!r.ok) return void toast.error(r.error);
                setPix({ codigo: r.codigo, qr: r.qr });
              })
            }
            className="flex h-12 items-center justify-between rounded-control bg-foreground px-5 text-15 font-semibold text-background transition-transform duration-150 active:scale-[0.99] disabled:opacity-60"
          >
            {gerando ? "Gerando…" : temPix ? "Gerar cobrança Pix" : "Pedir o Pix no WhatsApp"}
            <ArrowRight className="size-5" strokeWidth={2} />
          </button>
        )
      ) : (
        <a
          href={linkCartao ?? zap("Quero pagar no cartão.") ?? "#"}
          target="_blank"
          rel="noreferrer"
          aria-disabled={!linkCartao && !whatsapp}
          className="flex h-12 items-center justify-between rounded-control bg-foreground px-5 text-15 font-semibold text-background transition-transform duration-150 active:scale-[0.99] aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          {linkCartao ? "Pagar com cartão" : "Pedir o link do cartão no WhatsApp"}
          <ArrowRight className="size-5" strokeWidth={2} />
        </a>
      )}
      <p className="text-12 text-muted-foreground">Seus dados servem só para identificar o seu pagamento. Não pedimos dados do cartão aqui.</p>
    </section>
  );
}
