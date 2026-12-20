/**
 * Uso: npx tsx scripts/novo-cliente.ts --nome "Fulano de Tal" --email fulano@x.com --negocio "Placas X" [--sufixo cidade]
 * Mostra o projeto, o esquema, o link e as variáveis prontas para a Vercel.
 */
import { planoPainel } from "../lib/novo-cliente";

const args = process.argv.slice(2);
const pegar = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const nome = pegar("nome");
const negocio = pegar("negocio");
if (!nome || !negocio) {
  console.error('Faltou --nome ou --negocio. Ex.: --nome "Jose Ronaldo Cunha" --negocio "Nilo NFC" --email a@b.com');
  process.exit(1);
}
console.log(JSON.stringify(planoPainel({ nome, negocio, email: pegar("email") }, pegar("sufixo")), null, 2));
