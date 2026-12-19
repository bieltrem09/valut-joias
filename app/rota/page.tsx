import type { Metadata } from "next";
import { getResumo } from "@/lib/data/vendas";
import type { Period } from "@/lib/period";
import { todaySP } from "@/lib/dates";
import { RotaView } from "@/components/rota/rota-view";

export const metadata: Metadata = { title: "Rota de visitas" };

export default async function RotaPage() {
  // Ticket médio dos últimos 90 dias, para o "Potencial de venda" da rota.
  const ate = todaySP();
  const de = new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10);
  const resumo = await getResumo({ de, ate } as Period).catch(() => null);

  return (
    <div data-largo className="grid gap-4">
      <div className="hidden lg:block">
        <p className="eyebrow text-primary">Rota de visitas</p>
        <p className="mt-1 text-20 font-medium tracking-[-0.015em] text-subtle-foreground">Os melhores alvos perto de você, na ordem certa.</p>
      </div>
      <RotaView ticketMedio={resumo?.ticketMedio ?? 0} />
    </div>
  );
}
