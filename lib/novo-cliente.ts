/**
 * Base para criar o painel de um novo assinante: a partir do nome, e-mail e
 * negócio, monta o nome do projeto na Vercel, o esquema do banco e as variáveis.
 * O passo a passo completo está no CLAUDE.md ("Novo painel de assinante").
 */

export type DadosCliente = { nome: string; email?: string | null; negocio: string };

export type PlanoPainel = {
  projeto: string;
  esquema: string;
  url: string;
  variaveis: { key: string; value: string; target: string[]; type: "plain" }[];
};

/** Projetos que já existem na equipe e não podem ser reaproveitados. */
export const RESERVADOS = ["basik7", "basik7-demo", "basik7-amigo", "ecloura-painel", "public"];

function semAcento(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** "Nilo NFC" -> "nilo-nfc" (nome do projeto e do link .vercel.app). */
export function slugProjeto(negocio: string): string {
  const s = semAcento(negocio)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  if (!s) throw new Error("Nome do negócio vazio.");
  return /^[a-z]/.test(s) ? s : `p-${s}`;
}

/** "nilo-nfc" -> "nilo_nfc" (esquema do Postgres; mesmo formato que lib/db/schema.ts aceita). */
export function esquemaDe(projeto: string): string {
  const e = projeto.replace(/-/g, "_").slice(0, 41);
  if (!/^[a-z][a-z0-9_]{1,40}$/.test(e)) throw new Error(`Esquema inválido: ${e}`);
  return e;
}

/** "Jose Ronaldo Cunha" -> "Jose Ronaldo" (nome que aparece no painel). */
export function nomeCurto(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const [primeiro, ...resto] = partes;
  const segundo = resto.find((p) => !/^(da|de|do|das|dos|e)$/i.test(p));
  return [primeiro, segundo].filter(Boolean).join(" ");
}

export function planoPainel(d: DadosCliente, sufixo?: string): PlanoPainel {
  let projeto = slugProjeto(d.negocio);
  if (sufixo) projeto = `${projeto}-${slugProjeto(sufixo)}`.slice(0, 40);
  if (RESERVADOS.includes(projeto)) projeto = `${projeto}-painel`;
  const esquema = esquemaDe(projeto);
  const url = `https://${projeto}.vercel.app`;
  const ambos = ["production", "preview"];
  const variaveis: PlanoPainel["variaveis"] = [
    { key: "DB_SCHEMA", value: esquema, target: ambos, type: "plain" },
    { key: "OWNER_NAME", value: nomeCurto(d.nome), target: ambos, type: "plain" },
    ...(d.email?.trim() ? [{ key: "OWNER_EMAIL", value: d.email.trim().toLowerCase(), target: ambos, type: "plain" as const }] : []),
    { key: "PUBLIC_URL", value: url, target: ["production"], type: "plain" },
  ];
  return { projeto, esquema, url, variaveis };
}
