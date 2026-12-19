"use client";

import type { Resumo } from "@/lib/finance";
import { formatBRL, formatPct } from "@/lib/format";
import { RollingNumber } from "@/components/ui/rolling-number";

/** O dia de hoje, sempre visível: quanto entrou (bruto), quanto sobrou (líquido) e quanto do bruto vira líquido. */
export function FaixaHoje({ hoje }: { hoje: Resumo }) {
  const fica = hoje.receitaBruta > 0 ? hoje.lucroLiquido / hoje.receitaBruta : null;
  return (
    <section aria-labelledby="faixa-hoje" className="surface grid gap-3 p-4 sm:grid-cols-[auto_1fr_1fr_1fr] sm:items-center sm:gap-6 sm:p-5">
      <h2 id="faixa-hoje" className="eyebrow text-primary">
        Hoje
      </h2>
      <div>
        <p className="text-12 text-muted-foreground">Faturamento bruto</p>
        <p className="font-mono text-20 font-medium tracking-[-0.02em] tabular">
          <RollingNumber value={hoje.receitaBruta} format={formatBRL} />
        </p>
      </div>
      <div>
        <p className="text-12 text-muted-foreground">Líquido (depois de custos e despesas)</p>
        <p className={`font-mono text-20 font-medium tracking-[-0.02em] tabular ${hoje.lucroLiquido < 0 ? "text-cost" : "text-profit"}`}>
          <RollingNumber value={hoje.lucroLiquido} format={formatBRL} />
        </p>
      </div>
      <div>
        <p className="text-12 text-muted-foreground">Do bruto vira líquido</p>
        <p className="font-mono text-20 font-medium tracking-[-0.02em] tabular">{fica == null ? "—" : formatPct(fica)}</p>
      </div>
    </section>
  );
}
