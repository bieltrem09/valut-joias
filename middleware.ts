import { NextResponse, type NextRequest } from "next/server";
import { apiBloqueada, areaBloqueada } from "@/lib/bloqueio-demo";

/**
 * Proteção mínima sem tela de login: HTTP Basic Auth.
 * Sem PANEL_USER/PANEL_PASS no .env, deixa passar (dev).
 */
export function middleware(req: NextRequest) {
  // Demonstração: Prospecção, Rota e Mentora ficam só para assinantes.
  if (process.env.DEMO_MODE === "1") {
    const path = req.nextUrl.pathname;
    if (apiBloqueada(path)) return NextResponse.json({ erro: "Disponível só para assinantes." }, { status: 403 });
    const area = areaBloqueada(path);
    if (area) {
      const url = req.nextUrl.clone();
      url.pathname = "/assinantes";
      url.search = `?area=${area.slice(1)}`;
      return NextResponse.rewrite(url);
    }
  }
  const user = process.env.PANEL_USER;
  const pass = process.env.PANEL_PASS;
  if (!user || !pass) return NextResponse.next();

  const header = req.headers.get("authorization");
  if (header?.startsWith("Basic ")) {
    try {
      const [u, ...rest] = atob(header.slice(6)).split(":");
      if (safeEqual(u, user) && safeEqual(rest.join(":"), pass)) return NextResponse.next();
    } catch {
      /* cabeçalho malformado: cai no 401 */
    }
  }
  return new NextResponse("Acesso restrito.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Basik7", charset="UTF-8"' },
  });
}

/** Comparação em tempo constante para não vazar tamanho/prefixo. */
function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export const config = {
  // /r/* é o link público das placas; /api/cron/* e /api/publico/* têm segredo próprio.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon\\.svg|icon\\.png|apple-icon\\.png|manifest\\.webmanifest|sw\\.js|offline\\.html|app/|\\.well-known/|r/|api/cron/|api/publico/).*)",
  ],
};
