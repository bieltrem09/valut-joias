"use client";

import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Copy, CreditCard, MessageCircle, QrCode } from "lucide-react";
import { gerarPixAssinatura, registrarPedido } from "@/app/assinar/actions";
import { Field, Input } from "@/components/ui/input";
import { formatBRL } from "@/lib/format";
import { DIAS_GRATIS } from "@/lib/plano";
import { cn } from "@/lib/utils";

type Forma = "pix" | "cartao";

export function Checkout({ preco, temPix, linkCartao, whatsapp }: { preco: number; temPix: boolean; linkCartao: string | null; whatsapp: string | null }) {
  const [forma, setForma] = React.useState<Forma>("pix");
  const [nome, setNome] = React.useState("");
  const [celular, setCelular] = React.useState("");
  const [negocio, setNegocio] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [pedidoId, setPedidoId] = React.useState<number | null>(null);
  const [pedido, setPedido] = React.useState<{ id: number | null; link: string | null } | null>(null);
  const [pix, setPix] = React.useState<{ codigo: string; qr: string } | null>(null);
  const [gerando, start] = React.useTransition();

  const mensagem = (extra: string, id?: number | null) =>
    `Oi! Quero assinar o Basik7${id ? ` (pedido #${id})` : ""}. ${extra}\nNome: ${nome || "-"}\nWhatsApp: ${celular || "-"}${email ? `\nE-mail: ${email}` : ""}${negocio ? `\nNegócio: ${negocio}` : ""}\nPlano: ${DIAS_GRATIS} dias grátis, depois ${formatBRL(preco)}/mês`;
  const zap = (extra: string, id?: number | null) => (whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensagem(extra, id))}` : null);

  /** Registra o pedido (para aparecer na lista de assinaturas) e segue para o WhatsApp com o número dele. */
  const pedirNoWhats = (extra: string) =>
    start(async () => {
      const r = await registrarPedido({ nome, whatsapp: celular, email, negocio, forma });
      if (!r.ok) return void toast.error(r.error);
      const link = zap(extra, r.id);
      setPedido({ id: r.id, link });
      if (link) window.location.href = link;
    });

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
          <Field label="WhatsApp com DDD" htmlFor="ck-cel">
            <Input id="ck-cel" type="tel" inputMode="tel" value={celular} onChange={(e) => setCelular(e.target.value)} autoComplete="tel" placeholder="(19) 99999-9999" />
          </Field>
          <Field label="E-mail (opcional)" htmlFor="ck-email">
            <Input id="ck-email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="voce@email.com" />
          </Field>
        </div>
        <Field label="Nome do seu negócio (opcional)" htmlFor="ck-neg">
          <Input id="ck-neg" value={negocio} onChange={(e) => setNegocio(e.target.value)} placeholder="Placas Fulano" />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <div>
          <p className="text-13 font-semibold text-profit">{DIAS_GRATIS} dias grátis para testar</p>
          <p className="font-mono text-28 font-medium tracking-[-0.02em] tabular">
            {formatBRL(preco)} <span className="font-sans text-13 font-normal text-muted-foreground">/ mês depois do teste</span>
          </p>
        </div>
        <p className="max-w-xs text-12 leading-relaxed text-muted-foreground">
          {forma === "pix"
            ? `Use ${DIAS_GRATIS} dias sem pagar nada. Depois, um Pix por mês; sem pagamento, o acesso encerra no fim do mês já pago.`
            : `Use ${DIAS_GRATIS} dias sem pagar nada. Depois, no cartão, a assinatura renova sozinha todo mês até você cancelar.`}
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
            {zap("Já paguei o Pix, segue o comprovante.", pedidoId) && (
              <a href={zap("Já paguei o Pix, segue o comprovante.", pedidoId)!} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-control text-14 font-medium text-profit ring-1 ring-border hover-fine:bg-muted">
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
                if (!temPix) return pedirNoWhats(`Quero começar os ${DIAS_GRATIS} dias grátis. Depois vou pagar por Pix.`);
                const ped = await registrarPedido({ nome, whatsapp: celular, email, negocio, forma });
                if (!ped.ok) return void toast.error(ped.error);
                const r = await gerarPixAssinatura({ nome, negocio });
                if (!r.ok) return void toast.error(r.error);
                setPedidoId(ped.id);
                setPix({ codigo: r.codigo, qr: r.qr });
              })
            }
            className="flex h-12 items-center justify-between rounded-control bg-foreground px-5 text-15 font-semibold text-background transition-transform duration-150 active:scale-[0.99] disabled:opacity-60"
          >
            {gerando ? "Abrindo…" : temPix ? "Gerar cobrança Pix" : `Começar ${DIAS_GRATIS} dias grátis`}
            <ArrowRight className="size-5" strokeWidth={2} />
          </button>
        )
      ) : (
        <a
          href={linkCartao ?? zap(`Quero começar os ${DIAS_GRATIS} dias grátis. Depois vou pagar no cartão.`) ?? "#"}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => {
            if (linkCartao || !whatsapp) return;
            e.preventDefault();
            pedirNoWhats(`Quero começar os ${DIAS_GRATIS} dias grátis. Depois vou pagar no cartão.`);
          }}
          aria-disabled={!linkCartao && !whatsapp}
          className="flex h-12 items-center justify-between rounded-control bg-foreground px-5 text-15 font-semibold text-background transition-transform duration-150 active:scale-[0.99] aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          {linkCartao ? "Pagar com cartão" : `Começar ${DIAS_GRATIS} dias grátis`}
          <ArrowRight className="size-5" strokeWidth={2} />
        </a>
      )}
      {pedido && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-card bg-profit-soft p-4">
          <CheckCircle2 className="size-5 shrink-0 text-profit" strokeWidth={1.75} />
          <p className="min-w-0 flex-1 text-14">
            <span className="font-semibold">{pedido.id ? `Pedido #${pedido.id} enviado.` : "Pedido enviado."}</span> Termine a conversa no WhatsApp para liberar seus dias grátis.
          </p>
          {pedido.link && (
            <a href={pedido.link} className="text-14 font-medium text-profit underline-offset-4 hover-fine:underline">
              Abrir WhatsApp
            </a>
          )}
        </div>
      )}
      <p className="text-12 text-muted-foreground">Seus dados servem só para identificar o seu pagamento. Não pedimos dados do cartão aqui.</p>
    </section>
  );
}
