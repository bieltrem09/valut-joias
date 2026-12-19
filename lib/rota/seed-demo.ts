/** Modo demonstração: comércios fictícios no centro de Campinas/SP, para ver a aba funcionando sem internet de busca. */
import type { Estabelecimento } from "./tipos";

export const CENTRO_DEMO = { lat: -22.9056, lng: -47.0608 };

const base: [string, number, number, number, number, string][] = [
  ["Pizzaria Bella Napoli", 0.0021, 0.0012, 3.6, 184, "(19) 99812-4410"],
  ["Forno da Vila", -0.0018, 0.0026, 4.8, 612, "(19) 3232-1188"],
  ["Pizza & Cia Cambuí", 0.0039, -0.0021, 4.1, 97, "(19) 99144-0201"],
  ["Cantina do Largo", -0.0031, -0.0015, 3.9, 233, "(19) 3255-7730"],
  ["Massa Fina Pizzaria", 0.0008, 0.0044, 4.5, 41, "(19) 98120-5566"],
  ["Pizzaria Estação", -0.0046, 0.0009, 3.4, 128, "(19) 99620-3184"],
  ["La Piazza Campinas", 0.0052, 0.0031, 4.7, 455, "(19) 3294-6620"],
  ["Pizza Rápida 24h", -0.0009, -0.0038, 3.2, 66, "(19) 98877-0042"],
  ["Don Corleone Pizzas", 0.0027, -0.0047, 4.3, 312, "(19) 3236-9015"],
  ["Pizzaria Bom Sabor", -0.0055, -0.0033, 3.8, 52, "(19) 99231-7748"],
];

export const ESTABELECIMENTOS_DEMO: Estabelecimento[] = base.map(([nome, dLat, dLng, rating, total, telefone], i) => ({
  id: `demo-${i + 1}`,
  nome,
  lat: CENTRO_DEMO.lat + dLat,
  lng: CENTRO_DEMO.lng + dLng,
  categoria: "Pizzaria",
  endereco: "Centro, Campinas - SP",
  rating,
  total,
  telefone,
  fotoUrl: null,
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nome + " Campinas")}`,
  aberto: true,
  horario: "Fecha às 23:00",
}));
