/** Áreas fechadas para o visitante da demonstração: só quem assina usa. */
export const AREAS_BLOQUEADAS_DEMO = ["/prospeccao", "/rota", "/mentora"] as const;

export const APIS_BLOQUEADAS_DEMO = ["/api/prospeccao", "/api/rota", "/api/mentora"] as const;

export const areaBloqueada = (path: string) => AREAS_BLOQUEADAS_DEMO.find((a) => path === a || path.startsWith(a + "/")) ?? null;
export const apiBloqueada = (path: string) => APIS_BLOQUEADAS_DEMO.some((a) => path === a || path.startsWith(a + "/"));
