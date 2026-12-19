/**
 * Modo demonstração (DEMO_MODE=1): o painel abre com dados de exemplo, para mostrar
 * a quem pode assinar o sistema. Roda no banco em memória, então o que o visitante
 * mexer some sozinho quando a função reinicia. Nenhum dado real é usado.
 */
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as s from "./schema";

export const modoDemo = process.env.DEMO_MODE === "1";

type DB = NodePgDatabase<typeof s>;

/** Sorteio com semente fixa: toda instância nasce com os mesmos números. */
function sorteio(semente = 7) {
  let x = semente;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

const dia = (offset: number) => {
  const d = new Date(Date.now() - 3 * 3_600_000); // horário de Brasília
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

const EMPRESAS: [string, string, string, number, number, string][] = [
  ["Pizzaria Forno Bom", "Pizzaria", "Limeira", 4.3, 86, "Carla"],
  ["Barbearia Navalha de Ouro", "Barbearia", "Limeira", 4.8, 142, "Rafael"],
  ["Studio Bella Estética", "Estética", "Americana", 4.6, 58, "Juliana"],
  ["Açaí da Praça", "Açaí", "Limeira", 4.1, 37, "Marcos"],
  ["Pet Shop Amigo Fiel", "Pet shop", "Piracicaba", 4.7, 210, "Fernanda"],
  ["Padaria Pão Quente", "Padaria", "Limeira", 3.9, 64, "Seu Antônio"],
  ["Hamburgueria Brasa 22", "Hamburgueria", "Americana", 4.5, 175, "Diego"],
  ["Salão Espaço Belle", "Salão de beleza", "Limeira", 4.9, 31, "Patrícia"],
  ["Clínica Sorriso Leve", "Clínica odontológica", "Piracicaba", 4.4, 97, "Dr. Paulo"],
  ["Sorveteria Gelato Mio", "Sorveteria", "Limeira", 4.2, 49, "Bruna"],
  ["Academia Força Total", "Academia", "Americana", 4.0, 120, "Thiago"],
  ["Restaurante Sabor de Casa", "Restaurante", "Limeira", 4.6, 233, "Dona Lúcia"],
];

const AUTORES = ["Ana P.", "João M.", "Carlos S.", "Mariana R.", "Pedro H.", "Luana C.", "Rodrigo F.", "Beatriz L."];
const TEXTOS = [
  "Atendimento excelente, voltarei com certeza!",
  "Lugar muito bom, ambiente limpo e organizado.",
  "Gostei muito, recomendo pra todo mundo.",
  "Ótimo custo-benefício, equipe atenciosa.",
  "Muito bom, só demorou um pouquinho.",
];

export async function semear(db: DB) {
  const r = sorteio();
  const agora = new Date().toISOString();

  const empresas = await db
    .insert(s.empresas)
    .values(
      EMPRESAS.map(([nome, categoria, cidade, rating, total, contato], i) => ({
        nome,
        categoria,
        cidade,
        endereco: `Rua das Flores, ${100 + i * 37} - Centro, ${cidade} - SP`,
        rating,
        totalAvaliacoes: total,
        avaliacoesNaInstalacao: Math.max(0, total - 12 - Math.round(r() * 30)),
        contatoNome: contato,
        contatoCargo: i % 3 === 0 ? "Sócia" : "Dono",
        telefone: `(19) 9${String(8100 + i * 37).padStart(4, "0")}-${String(1000 + i * 211).slice(0, 4)}`,
        criadaEm: dia(-110 + i * 8),
      })),
    )
    .returning({ id: s.empresas.id, criadaEm: s.empresas.criadaEm, total: s.empresas.totalAvaliacoes, rating: s.empresas.rating });

  // Placas: uma ou duas por cliente, quase todas ativas, com toques reais por dia.
  let codigo = 1;
  const placas: { id: number; empresaId: number; desde: string }[] = [];
  for (const e of empresas) {
    const n = r() < 0.4 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const [p] = await db
        .insert(s.placas)
        .values({
          codigo: `DEMO${String(codigo++).padStart(3, "0")}`,
          tipo: k === 1 && r() < 0.5 ? "Instagram" : "Avaliação Google",
          destinoUrl: "https://www.google.com/maps",
          status: r() < 0.9 ? "Ativa" : "Pendente de envio",
          leituras: 0,
          empresaId: e.id,
          ativadaEm: e.criadaEm,
        })
        .returning({ id: s.placas.id });
      placas.push({ id: p.id, empresaId: e.id, desde: e.criadaEm });
    }
  }

  // Vendas ao longo de ~4 meses (e uma hoje, para a faixa "Hoje" ter número).
  const offsets = [...Array.from({ length: 46 }, () => -Math.floor(r() * 115)), 0, 0, -1];
  for (const off of offsets.sort((a, b) => a - b)) {
    const e = empresas[Math.floor(r() * empresas.length)];
    const qtd = r() < 0.25 ? 2 : 1;
    const valor = qtd * [80, 89.9, 99.9, 120][Math.floor(r() * 4)];
    const [v] = await db
      .insert(s.vendas)
      .values({
        empresaId: e.id,
        data: dia(off),
        valorVenda: valor,
        custoPlaca: 18 * qtd,
        custoGravacao: 4 * qtd,
        frete: r() < 0.3 ? 8 : 0,
        taxaPagamento: r() < 0.4 ? Math.round(valor * 0.03 * 100) / 100 : 0,
        status: off > -5 && r() < 0.3 ? "pendente" : r() < 0.04 ? "cancelada" : "paga",
        metodo: r() < 0.7 ? "Pix" : "Cartão",
      })
      .returning({ id: s.vendas.id });
    const doCliente = placas.filter((p) => p.empresaId === e.id).slice(0, qtd);
    if (doCliente.length) await db.insert(s.vendaPlacas).values(doCliente.map((p) => ({ vendaId: v.id, placaId: p.id })));
  }

  // Toques por dia nos últimos 30 dias.
  for (const p of placas) {
    const linhas = [];
    let soma = 0;
    for (let d = -29; d <= 0; d++) {
      if (dia(d) < p.desde) continue;
      const total = Math.floor(r() * 6);
      if (!total) continue;
      soma += total;
      linhas.push({ placaId: p.id, data: dia(d), total });
    }
    if (linhas.length) await db.insert(s.leituras).values(linhas);
    await db.update(s.placas).set({ leituras: soma + Math.floor(r() * 40) }).where(eq(s.placas.id, p.id));
  }

  // Crescimento das avaliações: uma medição por semana desde a instalação.
  for (const e of empresas) {
    const linhas = [];
    const semanas = Math.max(1, Math.floor((Date.now() - new Date(e.criadaEm).getTime()) / (7 * 86_400_000)));
    for (let w = semanas; w >= 0; w--) {
      linhas.push({ empresaId: e.id, data: dia(-w * 7), total: Math.max(0, (e.total ?? 0) - Math.round(w * (1.5 + r() * 2))), rating: e.rating, fonte: "manual" as const });
    }
    await db.insert(s.avaliacoesHistorico).values(linhas);
    await db.insert(s.reviews).values(
      [0, 1, 2].map((k) => ({
        empresaId: e.id,
        autor: AUTORES[Math.floor(r() * AUTORES.length)],
        nota: k === 2 && r() < 0.3 ? 4 : 5,
        texto: TEXTOS[Math.floor(r() * TEXTOS.length)],
        data: dia(-Math.floor(r() * 20)),
      })),
    );
  }

  await db.insert(s.despesas).values([
    { descricao: "Anúncio no Instagram", categoria: "Anúncios", valor: 120, data: dia(-40) },
    { descricao: "Anúncio no Instagram", categoria: "Anúncios", valor: 150, data: dia(-10) },
    { descricao: "Gravador NFC", categoria: "Ferramentas", valor: 89.9, data: dia(-100) },
    { descricao: "Frete das placas", categoria: "Frete", valor: 32, data: dia(-60) },
    { descricao: "Frete das placas", categoria: "Frete", valor: 28, data: dia(-18) },
    { descricao: "Gasolina das visitas", categoria: "Outros", valor: 80, data: dia(-5) },
    { descricao: "Taxa da maquininha", categoria: "Taxas", valor: 19.9, data: dia(-30) },
  ]);

  const prods = await db
    .insert(s.produtos)
    .values([
      { nome: "Placa NFC Google · preta", sku: "PG-PRETA", categoria: "Avaliação Google", custo: 18, preco: 89.9, quantidade: 14, estoqueMinimo: 5, fornecedor: "Acrílicos Paulista", localizacao: "Gaveta 1", criadoEm: agora, atualizadoEm: agora },
      { nome: "Placa NFC Google · branca", sku: "PG-BRANCA", categoria: "Avaliação Google", custo: 18, preco: 89.9, quantidade: 3, estoqueMinimo: 5, fornecedor: "Acrílicos Paulista", localizacao: "Gaveta 1", criadoEm: agora, atualizadoEm: agora },
      { nome: "Placa NFC Instagram", sku: "PI-PRETA", categoria: "Instagram", custo: 17, preco: 79.9, quantidade: 9, estoqueMinimo: 3, fornecedor: "NFC Brasil", localizacao: "Gaveta 2", criadoEm: agora, atualizadoEm: agora },
      { nome: "Display de balcão", sku: "DISP-01", categoria: "Acessório", custo: 6, preco: 20, quantidade: 22, estoqueMinimo: 10, fornecedor: "Acrílicos Paulista", localizacao: "Caixa A", criadoEm: agora, atualizadoEm: agora },
    ])
    .returning({ id: s.produtos.id, quantidade: s.produtos.quantidade });
  await db.insert(s.movimentos).values(prods.map((p) => ({ produtoId: p.id, tipo: "entrada" as const, delta: p.quantidade, saldo: p.quantidade, motivo: "Estoque inicial", criadoEm: agora })));

  const forn = await db
    .insert(s.fornecedores)
    .values([
      { nome: "Acrílicos Paulista", whatsapp: "(11) 90000-0000", cidade: "São Paulo", prazoDias: 7, pedidoMinimo: 10, frete: "Grátis acima de 20 un.", nota: 5, favorito: true, criadoEm: agora },
      { nome: "NFC Brasil", whatsapp: "(41) 90000-0000", cidade: "Curitiba", prazoDias: 10, pedidoMinimo: 5, frete: "Correios", nota: 4, favorito: false, criadoEm: agora },
    ])
    .returning({ id: s.fornecedores.id });
  await db.insert(s.ofertasFornecedor).values([
    { fornecedorId: forn[0].id, nome: "Placa avaliação Google acrílico preto", descricao: "Acrílico 3 mm, NFC + QR code, adesivo dupla face.", tipo: "Avaliação Google", material: "Acrílico", preco: 18, qtdMinima: 10, criadoEm: agora },
    { fornecedorId: forn[0].id, nome: "Display de balcão", descricao: "Suporte em L para a placa ficar em pé.", tipo: "Acessório", material: "Acrílico", preco: 6, qtdMinima: 10, criadoEm: agora },
    { fornecedorId: forn[1].id, nome: "Placa Instagram NFC", descricao: "PVC fosco com chip NTAG215.", tipo: "Instagram", material: "PVC", preco: 17, qtdMinima: 5, criadoEm: agora },
  ]);

  const LEADS: [string, string, number, number, "novo" | "contatado" | "negociando" | "fechado" | "perdido"][] = [
    ["Lanchonete do Zé", "Lanchonete", 3.8, 22, "novo"],
    ["Ótica Visão Clara", "Ótica", 4.2, 41, "novo"],
    ["Doceria Doce Mel", "Doceria", 4.5, 18, "contatado"],
    ["Auto Peças Rodão", "Autopeças", 3.6, 54, "contatado"],
    ["Estética Pele de Seda", "Estética", 4.0, 12, "negociando"],
    ["Pastelaria Japa", "Pastelaria", 4.3, 96, "negociando"],
    ["Mercadinho Bom Preço", "Mercado", 3.9, 77, "perdido"],
  ];
  await db.insert(s.leads).values(
    LEADS.map(([nome, categoria, rating, total, status], i) => ({
      placeId: `demo-lead-${i}`,
      nome,
      categoria,
      segmento: categoria.toLowerCase(),
      endereco: `Av. Brasil, ${200 + i * 45} - Limeira - SP`,
      telefone: `(19) 9${String(9100 + i * 13)}-${String(2000 + i * 77)}`,
      rating,
      totalAvaliacoes: total,
      score: Math.round(90 - rating * 8 + Math.min(30, total / 4)),
      status,
      criadoEm: agora,
      atualizadoEm: agora,
    })),
  );
}
