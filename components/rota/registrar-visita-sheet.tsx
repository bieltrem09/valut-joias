"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Field, Input, fieldClass } from "@/components/ui/input";
import { clienteDaVisita, registrarVisita } from "@/app/rota/actions";
import type { ParadaRota } from "@/hooks/use-rota";
import { cn } from "@/lib/utils";

const RESULTADOS = [
  { id: "fechou", label: "Fechou" },
  { id: "pensar", label: "Vai pensar" },
  { id: "sem-interesse", label: "Sem interesse" },
  { id: "volto", label: "Volto depois" },
  { id: "sem-dono", label: "Não achei o dono" },
] as const;
type Resultado = (typeof RESULTADOS)[number]["id"];

export function RegistrarVisitaSheet({
  parada,
  onClose,
  onRegistrada,
}: {
  parada: ParadaRota | null;
  onClose: () => void;
  onRegistrada: (id: string) => void;
}) {
  const router = useRouter();
  const ultima = React.useRef(parada);
  if (parada) ultima.current = parada;
  const p = parada ?? ultima.current;
  const [resultado, setResultado] = React.useState<Resultado | null>(null);
  const [notas, setNotas] = React.useState("");
  const [valor, setValor] = React.useState("");
  const [salva, setSalva] = React.useState<number | null>(null);
  const [pending, start] = React.useTransition();

  React.useEffect(() => {
    if (!parada) return;
    setResultado(null);
    setNotas("");
    setValor("");
    setSalva(null);
  }, [parada?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return null;

  const salvar = () =>
    start(async () => {
      if (!resultado) return;
      const r = await registrarVisita({
        placeId: p.id,
        nomeEmpresa: p.nome,
        resultado,
        notas,
        valor: resultado === "fechou" && valor ? Number(valor.replace(",", ".")) || null : null,
        lat: p.lat,
        lng: p.lng,
      });
      if (!r.ok) return void toast.error(r.error);
      onRegistrada(p.id);
      if (resultado === "fechou" && r.data) setSalva(r.data.id);
      else {
        toast.success("Visita registrada");
        onClose();
      }
    });

  return (
    <Sheet open={!!parada} onOpenChange={(o) => !o && onClose()} title="Registrar visita" description={p.nome}>
      {salva ? (
        <div className="grid gap-4">
          <p className="text-14">Venda fechada. Quer já cadastrar a {p.nome} como cliente, com nota, foto e endereço do Google?</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await clienteDaVisita({
                    visitaId: salva,
                    nome: p.nome,
                    placeId: p.id,
                    categoria: p.categoria,
                    endereco: p.endereco,
                    telefone: p.telefone,
                    rating: p.rating,
                    total: p.total,
                    fotoUrl: p.fotoUrl,
                    mapsUrl: p.mapsUrl,
                  });
                  if (!r.ok) return void toast.error(r.error);
                  toast.success(`${p.nome} virou cliente`, { action: { label: "Ver", onClick: () => router.push("/clientes") } });
                  onClose();
                })
              }
            >
              Criar cliente
            </Button>
            <Button variant="ghost" onClick={onClose}>
              Agora não
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            salvar();
          }}
        >
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-13 font-medium">Como foi?</legend>
            <div className="flex flex-wrap gap-2">
              {RESULTADOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={resultado === r.id}
                  onClick={() => setResultado(r.id)}
                  className={cn(
                    "h-10 rounded-full px-4 text-13 font-medium ring-1 transition-[background-color,color,transform] duration-150 active:scale-[0.96] coarse:h-11",
                    resultado === r.id ? "bg-primary text-primary-foreground ring-primary" : "ring-border hover-fine:bg-muted",
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </fieldset>
          {resultado === "fechou" && (
            <Field label="Valor fechado (R$)" htmlFor="visita-valor">
              <Input id="visita-valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="80" className="font-mono tabular" />
            </Field>
          )}
          <Field label="Anotação" htmlFor="visita-notas" hint="Ex.: falar com a Marina na sexta depois das 15h.">
            <textarea id="visita-notas" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} className={cn(fieldClass, "h-auto py-2.5")} />
          </Field>
          <Button type="submit" variant="primary" disabled={!resultado || pending} className="justify-self-end">
            {pending ? "Salvando…" : "Salvar visita"}
          </Button>
        </form>
      )}
    </Sheet>
  );
}
