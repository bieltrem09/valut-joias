"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, ready, schema as s, must } from "@/lib/db";
import { todaySP } from "@/lib/dates";
import { cidadeDoEndereco } from "@/lib/ficha-google";
import { criarEmpresa } from "@/app/actions";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const VisitaSchema = z.object({
  placeId: z.string().min(1).max(200),
  nomeEmpresa: z.string().trim().min(1).max(200),
  resultado: z.enum(["fechou", "pensar", "sem-interesse", "volto", "sem-dono"]),
  notas: z.string().max(2000).optional(),
  valor: z.number().min(0).max(1_000_000).nullable().optional(),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
});

/** Guarda o que aconteceu numa parada da rota. */
export async function registrarVisita(input: z.input<typeof VisitaSchema>): Promise<Result<{ id: number }>> {
  const v = VisitaSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "Confira o resultado da visita." };
  await ready();
  const row = await db
    .insert(s.visitas)
    .values({
      ...v.data,
      notas: v.data.notas?.trim() || null,
      valor: v.data.valor ?? null,
      lat: v.data.lat ?? null,
      lng: v.data.lng ?? null,
      data: todaySP(),
      criadaEm: new Date().toISOString(),
    })
    .returning({ id: s.visitas.id })
    .then(must);
  return { ok: true, data: { id: row.id } };
}

const ClienteSchema = z.object({
  visitaId: z.number().int(),
  nome: z.string().trim().min(1).max(200),
  placeId: z.string().nullable(),
  categoria: z.string().nullable(),
  endereco: z.string().nullable(),
  telefone: z.string().nullable(),
  rating: z.number().nullable(),
  total: z.number().nullable(),
  fotoUrl: z.string().nullable(),
  mapsUrl: z.string().nullable(),
});

/** Visita fechada vira cliente, já com os dados do Google. */
export async function clienteDaVisita(input: z.input<typeof ClienteSchema>): Promise<Result<{ id: number }>> {
  const c = ClienteSchema.safeParse(input);
  if (!c.success) return { ok: false, error: "Dados do estabelecimento incompletos." };
  const d = c.data;
  const googleId = d.placeId?.startsWith("ChIJ") ? d.placeId : null;
  const r = await criarEmpresa({
    nome: d.nome,
    categoria: d.categoria ?? "",
    cidade: cidadeDoEndereco(d.endereco) ?? "—",
    telefone: d.telefone ?? "",
    google: {
      placeId: googleId,
      endereco: d.endereco,
      mapsUrl: d.mapsUrl,
      linkAvaliacao: googleId ? `https://search.google.com/local/writereview?placeid=${googleId}` : null,
      rating: d.rating,
      totalAvaliacoes: d.total,
      fotoUrl: d.fotoUrl,
    },
  });
  if (!r.ok) return r;
  if (r.data) await db.update(s.visitas).set({ empresaId: r.data.id }).where(eq(s.visitas.id, d.visitaId));
  revalidatePath("/clientes");
  return r;
}
