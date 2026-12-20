# Basik7 — painel (Next.js 15 + Drizzle + Supabase, na Vercel)

Fale sempre em português. Não mude comportamento nem visual que não foi pedido.
Nunca mostre nem decifre segredos; chaves e senhas quem cola na Vercel é o dono.

## Vercel
- Equipe: `team_scn2py52DVdbBA7iqX9Jf5Jy` (apelido `biel11`).
- Painel do dono: projeto `prj_ZF61BL4HpZQJcIv7GTstdlw778qQ` (basik7.vercel.app).
- Demonstração: `prj_HQijoElOvaoM8IkLNQrGJ4saS9iS` (basik7-demo.vercel.app, `DEMO_MODE=1`).
- Banco Supabase compartilhado: store `store_3mk7WNjRPkRRpDNy`.
- Publicar: `create_deployment` com `gitSource {type: github, org: bieltrem09, repo: valut-joias, ref: <branch>, sha}`, `target: production`.
- O Bash não acessa `*.vercel.app` (proxy); confira páginas com `web_fetch_vercel_url`.

## Novo painel de assinante (base pronta — só trocar os dados)

Quando o dono mandar os dados de um cliente que pagou (nome, e-mail, negócio, WhatsApp),
o programa já está pronto: cada assinante recebe um projeto próprio na Vercel, com o mesmo
código, e os dados dele ficam num esquema separado do mesmo Postgres (`DB_SCHEMA`).
Painéis de assinante já vêm com: todas as funções, página Assinaturas escondida, pedidos
públicos recusados, e proteção contra print/cópia com marca d'água do nome e e-mail
(`components/shell/protecao-tela.tsx`). Nada de código novo é preciso.

Documentos pessoais do cliente (RG, CPF etc.) **não** vão para o repositório nem para variáveis.

1. Montar o plano: `npx tsx scripts/novo-cliente.ts --nome "<nome completo>" --email <email> --negocio "<negócio>"`
   (`--sufixo <cidade>` se o nome do projeto já existir). Confira com `list_projects` que o
   `projeto` está livre.
2. `create_project` na equipe com `name: <projeto>`, `framework: "nextjs"`, `ssoProtection: null`,
   `environmentVariables: <variaveis do plano>`. Depois `update_project` com `nodeVersion: "24.x"`.
3. Pedir ao dono para ligar o banco (não há ferramenta para isso): Vercel → Storage → banco
   Supabase → **Connect Project** → escolher `<projeto>` → marcar Production e Preview →
   Connect, **deixando o prefixo vazio**. Esperar ele dizer "pronto".
4. Conferir com `filter_project_envs` que `POSTGRES_URL` apareceu. Publicar no projeto novo
   (último commit da branch). Esperar READY.
5. Testar: `web_fetch_vercel_url` em `<url>/clientes` deve ter o nome do cliente e `protecao-marca`,
   e **não** pode ter "Banco temporário" (sinal de banco desligado). Nenhum painel mostra (só com `MOSTRAR_TECNICO=1`)
   detalhes técnicos em Configurações (banco, chaves, senha). Ver `get_runtime_errors`.
6. Avisar o dono: link pronto; mandar acesso em **Assinaturas → pedido #N → colar link →
   Mandar acesso**. Senha do link: o dono cria `PANEL_USER`/`PANEL_PASS` no projeto (nunca
   crie senha por ele) e então republique.

Painéis já criados: `nilo-nfc` (`prj_bH7emWxMCTnL2YRH3rFYaflWmULm`, pedido #3).

## Checagens antes de publicar
`npx tsc --noEmit`, `npx eslint`, `npx vitest run`, `next build`.
