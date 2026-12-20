import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { configAssinatura } from "@/lib/pix";
import { formatBRL } from "@/lib/format";
import { CartaoPlano } from "@/components/assinatura/cartao-plano";
import { DIAS_GRATIS } from "@/lib/plano";
import { Checkout } from "@/components/assinatura/checkout";

export const metadata: Metadata = { title: "Checkout · Basik7" };

export default function CheckoutPage() {
  const c = configAssinatura();
  return (
    <div className="mx-auto grid max-w-5xl gap-6 py-4 md:py-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <aside className="relative grid content-between gap-8 overflow-hidden rounded-card p-6 text-white ring-1 ring-border md:p-8">
        <div className="absolute inset-0 -z-10 bg-[url(/app/abertura-roxo.webp)] bg-cover bg-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/70 via-black/45 to-black/80" />
        <p className="text-12 font-semibold tracking-[0.14em] text-white/80 uppercase">Basik7 / Checkout</p>
        <CartaoPlano className="mx-auto" />
        <div className="grid gap-4">
          <p className="text-28 font-semibold tracking-[-0.02em] md:text-[36px] md:leading-[1.1]">Venda mais placas.</p>
          <p className="flex items-center gap-2 border-t border-white/20 pt-4 text-13 text-white/80">
            <ShieldCheck className="size-4" strokeWidth={1.75} /> {DIAS_GRATIS} dias grátis, depois {formatBRL(c.preco)}/mês. Pagamento direto, por Pix, sem intermediário.
          </p>
        </div>
      </aside>
      <Checkout preco={c.preco} temPix={!!c.pix} linkCartao={c.linkCartao} whatsapp={c.whatsapp} />
    </div>
  );
}
