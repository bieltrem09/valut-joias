import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { BENEFICIOS, DIAS_GRATIS } from "@/lib/plano";
import { configAssinatura } from "@/lib/pix";
import { formatBRL } from "@/lib/format";
import { CartaoPlano } from "@/components/assinatura/cartao-plano";

export const metadata: Metadata = { title: "Assine o Basik7" };

export default function AssinarPage() {
  const { preco } = configAssinatura();
  return (
    <div className="mx-auto grid max-w-5xl gap-8 py-4 md:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
      <div className="grid gap-6 lg:sticky lg:top-24">
        <div className="grid gap-3">
          <p className="eyebrow text-primary">Assinatura mensal</p>
          <h1 className="text-28 font-semibold tracking-[-0.02em] text-balance md:text-[40px] md:leading-[1.1]">Venda mais placas, com tudo num lugar só.</h1>
          <p className="text-16 leading-relaxed text-subtle-foreground">
            O mesmo painel que você está vendo, com os seus clientes, as suas vendas, e Prospecção, Rota e Mentora liberadas.
          </p>
        </div>
        <CartaoPlano className="hidden lg:block" />
      </div>

      <section aria-labelledby="plano" className="surface grid gap-6 p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="plano" className="text-20 font-semibold tracking-[-0.01em]">
              Plano Basik7
            </h2>
            <p className="mt-1 text-13 text-muted-foreground">Tudo liberado. Cancele quando quiser.</p>
          </div>
          <span className="rounded-full bg-primary/12 px-3 py-1 text-11 font-semibold tracking-wide text-primary uppercase">Completo</span>
        </div>

        <div className="grid gap-3 border-t border-border pt-5">
          <span className="w-fit rounded-full bg-profit-soft px-3 py-1 text-13 font-semibold text-profit">{DIAS_GRATIS} dias grátis para testar</span>
          <div className="grid gap-1.5">
            <div className="flex items-end gap-2">
              <span className="font-mono text-[44px] leading-none font-medium tracking-[-0.03em] tabular">{formatBRL(preco)}</span>
              <span className="pb-1 text-14 text-muted-foreground">/ mês</span>
            </div>
            <span className="text-13 text-muted-foreground">Só depois dos {DIAS_GRATIS} dias · Pix ou cartão</span>
          </div>
        </div>

        <Link
          href="/assinar/checkout"
          className="flex h-12 items-center justify-center gap-2 rounded-control bg-primary px-5 text-15 font-semibold text-primary-foreground shadow-hairline transition-transform duration-150 active:scale-[0.98]"
        >
          <Lock className="size-4" strokeWidth={2} /> Começar {DIAS_GRATIS} dias grátis <ArrowRight className="size-4" strokeWidth={2} />
        </Link>

        <ul className="grid divide-y divide-border">
          {BENEFICIOS.map((b) => (
            <li key={b.titulo} className="flex gap-3 py-3.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-profit-soft text-profit">
                <Check className="size-3.5" strokeWidth={2.5} />
              </span>
              <span>
                <span className="block text-14 font-medium">{b.titulo}</span>
                <span className="block text-13 leading-relaxed text-muted-foreground">{b.texto}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
