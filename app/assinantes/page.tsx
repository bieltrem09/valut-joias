import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, Lock, Radar, Route } from "lucide-react";

export const metadata: Metadata = { title: "Só para assinantes" };

const AREAS = {
  prospeccao: {
    icone: Radar,
    titulo: "Prospecção",
    texto: "Busca no Google Maps os comércios da sua cidade que mais precisam da placa, com nota, avaliações e WhatsApp, e organiza tudo num funil de vendas.",
  },
  rota: {
    icone: Route,
    titulo: "Rota de visitas",
    texto: "Escolhe o nicho, acha os 10 melhores alvos perto de você e monta a ordem de visita no mapa, com GPS acompanhando você na rua.",
  },
  mentora: {
    icone: GraduationCap,
    titulo: "Mentora de vendas",
    texto: "Roteiro completo da visita, do bom dia à venda, estilos de abordagem de vendedores reais e respostas prontas para cada objeção.",
  },
} as const;

type Props = { searchParams: Promise<{ area?: string }> };

export default async function AssinantesPage({ searchParams }: Props) {
  const { area } = await searchParams;
  const a = AREAS[(area ?? "") as keyof typeof AREAS] ?? AREAS.prospeccao;
  const Icone = a.icone;
  const zap = process.env.DEMO_WHATSAPP?.replace(/\D/g, "");

  return (
    <div className="mx-auto grid max-w-xl gap-6 py-6 md:py-12">
      <div className="surface grid gap-5 p-6 md:p-8">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-[14px] bg-primary/12 text-primary">
            <Icone className="size-6" strokeWidth={1.75} />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-12 font-medium text-muted-foreground">
            <Lock className="size-3.5" strokeWidth={1.75} /> Só para assinantes
          </span>
        </div>
        <div className="grid gap-2">
          <h1 className="text-28 font-semibold tracking-[-0.02em]">{a.titulo}</h1>
          <p className="text-16 leading-relaxed text-subtle-foreground">{a.texto}</p>
        </div>
        <p className="text-13 text-muted-foreground">
          Na demonstração você vê vendas, placas, clientes, estoque, fornecedores e despesas funcionando. Esta parte fica liberada para quem assina o Basik7.
        </p>
        <div className="flex flex-wrap gap-2">
          {zap && (
            <a
              href={`https://wa.me/${zap}?text=${encodeURIComponent(`Oi! Vi a demonstração do Basik7 e quero liberar a ${a.titulo}.`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center rounded-control bg-primary px-5 text-14 font-medium text-primary-foreground shadow-hairline transition-transform duration-150 active:scale-[0.98]"
            >
              Quero assinar
            </a>
          )}
          <Link href="/" className="inline-flex h-11 items-center rounded-control px-4 text-14 font-medium ring-1 ring-border hover-fine:bg-muted">
            Voltar ao painel
          </Link>
        </div>
      </div>
    </div>
  );
}
