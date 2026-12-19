import { z } from "zod";
import type { Ponto } from "./geo";

export const MODOS = ["melhores", "melhorar"] as const;
export const TRANSPORTES = ["pe", "carro"] as const;
export const RAIOS = [500, 1000, 2000, 5000] as const;

const coord = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });

export const BuscaSchema = z.object({
  nicho: z.string().trim().min(2).max(60),
  posicao: coord,
  raio: z.number().int().min(200).max(10_000),
  modo: z.enum(MODOS),
  minAvaliacoes: z.number().int().min(0).max(1000),
  soAbertos: z.boolean(),
});
export type Busca = z.infer<typeof BuscaSchema>;

export const RotaSchema = z.object({
  origem: coord,
  paradas: z.array(coord).min(1).max(25),
  transporte: z.enum(TRANSPORTES),
  voltar: z.boolean().default(false),
  /** Ordem fixada pelo dono (arrastou na lista): só calcula o trajeto, não reordena. */
  manterOrdem: z.boolean().default(false),
});
export type PedidoRota = z.infer<typeof RotaSchema>;

export type Estabelecimento = Ponto & {
  id: string;
  nome: string;
  categoria: string | null;
  endereco: string | null;
  rating: number | null;
  total: number | null;
  telefone: string | null;
  fotoUrl: string | null;
  mapsUrl: string;
  aberto: boolean | null;
  /** "Fecha às 22:00", "Abre às 18:00"… quando o Google diz. */
  horario: string | null;
};

export type Parada = Estabelecimento & { posicaoNota: number };

export type Trecho = { distanciaM: number; duracaoS: number };

export type RotaCalculada = {
  /** Índices de `paradas` (do pedido) na ordem de visita. */
  ordem: number[];
  /** Trajeto completo, da origem à última parada. */
  linha: Ponto[];
  /** Um trecho por parada, na ordem de visita (origem→1, 1→2…). */
  trechos: Trecho[];
  distanciaM: number;
  duracaoS: number;
  /** "osrm" quando veio de um roteador de ruas; "reta" quando é estimativa em linha reta. */
  fonte: "osrm" | "reta";
};

export type ResultadoBusca = { estabelecimentos: Parada[]; encontrados: number; demo: boolean };
