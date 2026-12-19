/** Atalhos de nicho da busca de rota (o texto vai direto para a busca do Google Maps). */
export const NICHOS_RAPIDOS = [
  "Pizzaria",
  "Sorveteria",
  "Barbearia",
  "Salão de beleza",
  "Clínica odontológica",
  "Pet shop",
  "Academia",
  "Restaurante",
  "Padaria",
  "Estética",
] as const;

/** Zoom do mapa do Google que cobre o raio pedido (mais perto = mais resultados do bairro). */
export const zoomDoRaio = (m: number) => (m <= 500 ? 17 : m <= 1000 ? 16 : m <= 2000 ? 15 : 14);
