"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, ExternalLink, Gift, Mail, MessageCircle, RotateCw, X } from "lucide-react";
import type { Assinatura } from "@/lib/db/schema";
import { diasAte, linkWhats, mensagens, ROTULO, situacao, type Situacao } from "@/lib/assinaturas";
import { cancelar, iniciarTeste, marcarPago, reativar, renovar, salvarPainel } from "@/app/assinaturas/actions";
import { DIAS_GRATIS } from "@/lib/plano";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field, Input } from "@/components/ui/input";
import { formatBRL } from "@/lib/format";
import { cn } from "@/lib/utils";

const TOM: Record<Situacao, "pending" | "brand" | "profit" | "cost" | "neutral"> = {
  aguardando: "pending",
  "liberar-teste": "brand",
  "em-teste": "brand",
  "teste-acaba": "pending",
  "teste-acabou": "cost",
  liberar: "brand",
  "em-dia": "profit",
  "vence-logo": "pending",
  atrasada: "cost",
  cancelada: "neutral",
};

const dataBR = (d: string) => d.slice(0, 10).split("-").reverse().join("/");
function telefone(d: string) {
  const n = d.replace(/^55(?=\d{10,11}$)/, "");
  return n.length === 11 ? `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}` : n.length === 10 ? `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}` : d;
}

function proximoPasso(a: Assinatura, sit: Situacao, hoje: string) {
  switch (sit) {
    case "aguardando":
      return `Crie o painel dele e toque em “Liberar ${DIAS_GRATIS} dias grátis”. Se ele preferir pagar já, mande o Pix.`;
    case "liberar-teste":
      return "Teste começou. Cole o endereço do painel e mande o acesso no WhatsApp.";
    case "em-teste":
      return `No teste grátis até ${dataBR(a.venceEm!)}. Perto do fim, mande o Pix para ele continuar.`;
    case "teste-acaba": {
      const d = diasAte(a.venceEm!, hoje);
      return d === 0 ? "O teste grátis termina hoje. Mande o Pix para ele continuar." : `O teste grátis termina em ${d} dia${d > 1 ? "s" : ""} (${dataBR(a.venceEm!)}). Mande o Pix.`;
    }
    case "teste-acabou":
      return `O teste grátis terminou em ${dataBR(a.venceEm!)}. Cobre o primeiro mês ou cancele o acesso.`;
    case "liberar":
      return "Pago. Crie o acesso com os dados acima, cole o endereço do painel e avise no WhatsApp.";
    case "em-dia":
      return `Tudo certo. Vale até ${dataBR(a.venceEm!)}.`;
    case "vence-logo": {
      const d = diasAte(a.venceEm!, hoje);
      return d === 0 ? "Vence hoje. Mande a cobrança da renovação." : `Vence em ${d} dia${d > 1 ? "s" : ""} (${dataBR(a.venceEm!)}). Mande a cobrança.`;
    }
    case "atrasada":
      return `Venceu em ${dataBR(a.venceEm!)}. Cobre a renovação ou cancele o acesso.`;
    case "cancelada":
      return "Cancelada. Desligue o painel dele se ainda estiver no ar.";
  }
}

export function AssinaturasView({ lista, hoje }: { lista: Assinatura[]; hoje: string }) {
  const [filtro, setFiltro] = React.useState<"abertas" | "todas">("abertas");
  const comSit = lista.map((a) => ({ a, sit: situacao(a, hoje) }));
  const mostrar = filtro === "abertas" ? comSit.filter((x) => x.sit !== "cancelada") : comSit;

  if (!lista.length)
    return (
      <div className="surface grid gap-2 p-6 text-center">
        <p className="text-15 font-semibold">Nenhum pedido ainda</p>
        <p className="text-13 text-muted-foreground">Quando alguém pedir para assinar pela demonstração, o pedido aparece aqui e o WhatsApp dele abre no seu número com o número do pedido.</p>
      </div>
    );

  return (
    <div className="grid gap-4">
      <div role="tablist" className="flex gap-2">
        {(["abertas", "todas"] as const).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filtro === f}
            onClick={() => setFiltro(f)}
            className={cn("h-9 rounded-full px-4 text-13 font-medium ring-1 transition-colors coarse:h-11", filtro === f ? "bg-foreground text-background ring-foreground" : "ring-border hover-fine:bg-muted")}
          >
            {f === "abertas" ? "Em andamento" : "Todas"}
          </button>
        ))}
      </div>
      <ul className="grid gap-3">
        {mostrar.map(({ a, sit }) => (
          <Cartao key={a.id} a={a} sit={sit} hoje={hoje} />
        ))}
      </ul>
    </div>
  );
}

function Cartao({ a, sit, hoje }: { a: Assinatura; sit: Situacao; hoje: string }) {
  const [pendente, start] = React.useTransition();
  const [editando, setEditando] = React.useState(sit === "liberar");
  const [url, setUrl] = React.useState(a.painelUrl ?? "");
  const [obs, setObs] = React.useState(a.observacao ?? "");
  // Assim que o pagamento é marcado, já abre o campo para colar o painel liberado.
  React.useEffect(() => {
    if (sit === "liberar" || sit === "liberar-teste") setEditando(true);
  }, [sit]);
  const comPainel = a.status === "ativa" || a.status === "teste";

  const rodar = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast.error(("error" in r && r.error) || "Não deu certo. Tente de novo.");
      else toast.success(ok);
    });

  const zap = (texto: string, rotulo: string, principal = false) => (
    <Button asChild size="sm" variant={principal ? "primary" : "secondary"}>
      <a href={linkWhats(a.whatsapp, texto)} target="_blank" rel="noreferrer">
        <MessageCircle /> {rotulo}
      </a>
    </Button>
  );

  return (
    <li className={cn("surface grid gap-4 p-4 md:p-5", sit === "cancelada" && "opacity-70")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-12 font-medium text-muted-foreground tabular">
            Pedido #{a.id} · {dataBR(a.criadoEm)} · {a.forma === "pix" ? "Pix" : "Cartão"} · {formatBRL(a.valor)}/mês
          </p>
          <p className="mt-1 truncate text-17 font-semibold">{a.nome}</p>
          {a.negocio && <p className="truncate text-13 text-subtle-foreground">{a.negocio}</p>}
        </div>
        <Chip tone={TOM[sit]}>{ROTULO[sit]}</Chip>
      </div>

      <dl className="grid gap-x-6 gap-y-1 text-13 sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="text-muted-foreground">WhatsApp</dt>
          <dd className="font-medium tabular">{telefone(a.whatsapp)}</dd>
        </div>
        {a.email && (
          <div className="flex min-w-0 gap-2">
            <dt className="text-muted-foreground">E-mail</dt>
            <dd className="truncate font-medium">{a.email}</dd>
          </div>
        )}
        {a.pagoEm && (
          <div className="flex gap-2">
            <dt className="text-muted-foreground">Último pagamento</dt>
            <dd className="font-medium tabular">{dataBR(a.pagoEm)}</dd>
          </div>
        )}
        {a.painelUrl && (
          <div className="flex min-w-0 gap-2">
            <dt className="text-muted-foreground">Painel</dt>
            <dd className="min-w-0 truncate">
              <a href={a.painelUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover-fine:underline">
                {a.painelUrl.replace(/^https?:\/\//, "")} <ExternalLink className="size-3.5" />
              </a>
            </dd>
          </div>
        )}
      </dl>
      {a.observacao && !editando && <p className="rounded-[10px] bg-muted/60 p-2.5 text-13 text-subtle-foreground">{a.observacao}</p>}

      <p className="text-13 text-foreground">{proximoPasso(a, sit, hoje)}</p>

      {editando && sit !== "cancelada" && comPainel && (
        <form
          className="grid gap-3 rounded-card p-3 ring-1 ring-border"
          onSubmit={(e) => {
            e.preventDefault();
            rodar(() => salvarPainel(a.id, url, obs), "Painel salvo");
            setEditando(false);
          }}
        >
          <Field label="Endereço do painel liberado" htmlFor={`url-${a.id}`}>
            <Input id={`url-${a.id}`} type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://nome-dele.vercel.app" />
          </Field>
          <Field label="Anotação (opcional)" htmlFor={`obs-${a.id}`}>
            <Input id={`obs-${a.id}`} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: usuário e senha entregues no WhatsApp" />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" size="sm" variant="primary" disabled={pendente}>
              Salvar
            </Button>
            {sit !== "liberar" && sit !== "liberar-teste" && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setEditando(false)}>
                Fechar
              </Button>
            )}
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {sit === "aguardando" && (
          <>
            <Button size="sm" variant="primary" disabled={pendente} onClick={() => rodar(() => iniciarTeste(a.id), `${DIAS_GRATIS} dias grátis liberados. Agora cole o painel.`)}>
              <Gift /> Liberar {DIAS_GRATIS} dias grátis
            </Button>
            {zap(mensagens.pix(a), "Mandar Pix no WhatsApp")}
            <Button size="sm" disabled={pendente} onClick={() => rodar(() => marcarPago(a.id), "Pagamento registrado. Agora libere o painel.")}>
              <Check /> Recebi o pagamento
            </Button>
          </>
        )}
        {a.status === "teste" && a.painelUrl && zap(mensagens.teste(a), "Mandar acesso do teste", sit === "em-teste")}
        {(sit === "em-teste" || sit === "teste-acaba" || sit === "teste-acabou") && (
          <>
            {zap(mensagens.fimTeste(a, hoje), "Mandar Pix do 1º mês", sit !== "em-teste")}
            <Button size="sm" disabled={pendente} onClick={() => rodar(() => marcarPago(a.id), "Pagamento registrado: 30 dias a partir de hoje.")}>
              <Check /> Recebi o pagamento
            </Button>
          </>
        )}
        {(sit === "em-dia" || sit === "vence-logo" || sit === "atrasada") && (
          <>
            {sit !== "em-dia" && zap(mensagens.renovar(a), "Cobrar renovação", true)}
            <Button size="sm" disabled={pendente} onClick={() => rodar(() => renovar(a.id), "Mais 30 dias registrados")}>
              <RotateCw /> Recebi a renovação
            </Button>
          </>
        )}
        {a.status === "ativa" && a.painelUrl && zap(mensagens.liberado(a), "Mandar acesso")}
        {comPainel && !editando && (
          <Button size="sm" variant="ghost" onClick={() => setEditando(true)}>
            {a.painelUrl ? "Editar painel" : "Colar painel"}
          </Button>
        )}
        {sit === "cancelada" ? (
          <Button size="sm" variant="ghost" disabled={pendente} onClick={() => rodar(() => reativar(a.id), "Pedido reaberto")}>
            <RotateCw /> Reabrir
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            disabled={pendente}
            className="ml-auto text-cost hover-fine:text-cost"
            onClick={() => {
              if (confirm(`Cancelar a assinatura de ${a.nome}?`)) rodar(() => cancelar(a.id), "Assinatura cancelada");
            }}
          >
            <X /> Cancelar
          </Button>
        )}
        {a.email && (
          <Button asChild size="sm" variant="ghost">
            <a href={`mailto:${a.email}`}>
              <Mail /> E-mail
            </a>
          </Button>
        )}
      </div>
    </li>
  );
}
