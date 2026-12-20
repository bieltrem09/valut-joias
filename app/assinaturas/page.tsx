import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db, ready, schema as s, modoDemo } from "@/lib/db";
import { ESQUEMA } from "@/lib/db/schema";
import { todaySP } from "@/lib/dates";
import { situacao } from "@/lib/assinaturas";
import { formatBRL } from "@/lib/format";
import { configAssinatura } from "@/lib/pix";
import { PageIntro } from "@/components/shell/page-intro";
import { AssinaturasView } from "@/components/assinaturas/assinaturas-view";

export const metadata: Metadata = { title: "Assinaturas" };
export const dynamic = "force-dynamic";

const ORDEM = { "liberar-teste": 0, liberar: 1, aguardando: 2, "teste-acabou": 3, atrasada: 4, "teste-acaba": 5, "vence-logo": 6, "em-teste": 7, "em-dia": 8, cancelada: 9 } as const;

export default async function AssinaturasPage() {
  // Só no painel do dono do Basik7: nem na demonstração nem no painel de um assinante.
  if (modoDemo || ESQUEMA) notFound();
  await ready();
  const hoje = todaySP();
  const todas = await db.select().from(s.assinaturas).orderBy(desc(s.assinaturas.id));
  const lista = todas.map((a) => ({ a, sit: situacao(a, hoje) })).sort((x, y) => ORDEM[x.sit] - ORDEM[y.sit]);
  const conta = (...sits: (keyof typeof ORDEM)[]) => lista.filter((x) => sits.includes(x.sit)).length;
  const receita = lista.filter((x) => x.a.status === "ativa" && x.sit !== "atrasada").reduce((t, x) => t + x.a.valor, 0);
  const whats = configAssinatura().whatsapp;

  const cards = [
    { rotulo: "Novos pedidos", valor: String(conta("aguardando")) },
    { rotulo: "Em teste grátis", valor: String(conta("liberar-teste", "em-teste", "teste-acaba", "teste-acabou")) },
    { rotulo: "Pagos para liberar", valor: String(conta("liberar")) },
    { rotulo: "Ativas", valor: String(conta("em-dia", "vence-logo", "liberar")) },
    { rotulo: "Vencem logo ou atrasadas", valor: String(conta("vence-logo", "atrasada")) },
    { rotulo: "Receita por mês", valor: formatBRL(receita) },
  ];

  return (
    <div className="grid max-w-3xl gap-6 md:gap-8">
      <PageIntro eyebrow="Assinaturas">Quem pediu o Basik7, quem está no teste grátis, quem já pagou e qual painel liberar.</PageIntro>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {cards.map((c) => (
          <li key={c.rotulo} className="surface grid content-between gap-2 p-4">
            <p className="text-12 leading-snug text-muted-foreground">{c.rotulo}</p>
            <p className="font-mono text-22 font-medium tracking-[-0.02em] tabular">{c.valor}</p>
          </li>
        ))}
      </ul>
      <AssinaturasView lista={lista.map((x) => x.a)} hoje={hoje} />
      <p className="text-12 text-muted-foreground">
        Os pedidos chegam pelo checkout da demonstração{whats ? ` e abrem o WhatsApp ${whats.replace(/^55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3")} com o número do pedido` : ""}. O número do pedido na mensagem é o mesmo daqui.
      </p>
    </div>
  );
}
