/**
 * Criação idempotente das tabelas (Postgres). Espelha `schema.ts`; roda uma vez
 * por processo, então o app sobe sem passo de migração (painel de um usuário só).
 * Funciona igual no Supabase e no PGlite local.
 */
export const DDL = /* sql */ `
create table if not exists empresas (
  id serial primary key,
  nome text not null,
  place_id text,
  categoria text not null,
  cidade text not null,
  endereco text,
  maps_url text,
  foto_url text,
  rating double precision,
  total_avaliacoes integer,
  avaliacoes_na_instalacao integer,
  contato_nome text,
  contato_cargo text,
  contato_foto_url text,
  telefone text,
  refreshed_at text,
  criada_em text not null
);
create table if not exists placas (
  id serial primary key,
  codigo text not null unique,
  tipo text not null,
  destino_url text not null,
  status text not null,
  leituras integer not null default 0,
  empresa_id integer not null references empresas(id) on delete cascade,
  ativada_em text
);
create index if not exists placas_empresa_idx on placas(empresa_id);
create table if not exists vendas (
  id serial primary key,
  empresa_id integer not null references empresas(id) on delete cascade,
  data text not null,
  valor_venda double precision not null,
  custo_placa double precision not null,
  custo_gravacao double precision not null,
  frete double precision not null,
  taxa_pagamento double precision not null,
  status text not null,
  metodo text not null
);
create index if not exists vendas_data_idx on vendas(data);
create index if not exists vendas_empresa_idx on vendas(empresa_id);
create table if not exists venda_placas (
  venda_id integer not null references vendas(id) on delete cascade,
  placa_id integer not null references placas(id) on delete cascade,
  primary key (venda_id, placa_id)
);
create table if not exists despesas (
  id serial primary key,
  descricao text not null,
  categoria text not null,
  valor double precision not null,
  data text not null
);
create index if not exists despesas_data_idx on despesas(data);
create table if not exists leituras (
  placa_id integer not null references placas(id) on delete cascade,
  data text not null,
  total integer not null,
  primary key (placa_id, data)
);
create table if not exists avaliacoes_historico (
  id serial primary key,
  empresa_id integer not null references empresas(id) on delete cascade,
  data text not null,
  rating double precision,
  total integer not null,
  fonte text not null default 'google'
);
create unique index if not exists aval_hist_empresa_dia on avaliacoes_historico(empresa_id, data);
create table if not exists reviews (
  id serial primary key,
  empresa_id integer not null references empresas(id) on delete cascade,
  autor text not null,
  nota integer not null,
  texto text not null,
  data text not null
);
create index if not exists reviews_empresa_idx on reviews(empresa_id);
create table if not exists fotos (
  empresa_id integer primary key references empresas(id) on delete cascade,
  mime text not null,
  bytes bytea not null,
  atualizada_em text not null
);
create table if not exists leads (
  id serial primary key,
  place_id text not null unique,
  nome text not null,
  categoria text,
  endereco text,
  lat double precision,
  lng double precision,
  telefone text,
  website text,
  maps_url text,
  rating double precision,
  total_avaliacoes integer,
  score integer not null,
  status text not null default 'novo',
  anotacao text,
  segmento text,
  empresa_id integer,
  criado_em text not null,
  atualizado_em text not null
);
create index if not exists leads_status_idx on leads(status);
create table if not exists buscas (
  id serial primary key,
  segmento text not null,
  local text not null,
  modo text not null,
  raio_km double precision,
  total integer not null,
  criada_em text not null
);
create table if not exists produtos (
  id serial primary key,
  nome text not null,
  sku text,
  categoria text,
  descricao text,
  custo double precision not null default 0,
  preco double precision not null default 0,
  quantidade integer not null default 0,
  estoque_minimo integer not null default 0,
  unidade text not null default 'un',
  fornecedor text,
  localizacao text,
  atributos jsonb not null default '[]'::jsonb,
  criado_em text not null,
  atualizado_em text not null
);
create table if not exists produto_fotos (
  id serial primary key,
  produto_id integer not null references produtos(id) on delete cascade,
  ordem integer not null default 0,
  mime text not null,
  bytes bytea not null,
  criada_em text not null
);
create index if not exists produto_fotos_produto_idx on produto_fotos(produto_id);
create table if not exists movimentos_estoque (
  id serial primary key,
  produto_id integer not null references produtos(id) on delete cascade,
  tipo text not null,
  delta integer not null,
  saldo integer not null,
  motivo text,
  criado_em text not null
);
create index if not exists movimentos_produto_idx on movimentos_estoque(produto_id);
create table if not exists uso_google (
  mes text primary key,
  buscas integer not null default 0,
  detalhes integer not null default 0,
  fotos integer not null default 0
);
create table if not exists falas_ia (
  id serial primary key,
  chave text not null unique,
  mime text not null,
  bytes bytea not null,
  caracteres integer not null,
  criada_em text not null
);
create table if not exists uso_voz (
  mes text primary key,
  caracteres integer not null default 0
);
create table if not exists fornecedores (
  id serial primary key,
  nome text not null,
  whatsapp text,
  site text,
  instagram text,
  cidade text,
  prazo_dias integer,
  pedido_minimo integer,
  frete text,
  nota integer,
  favorito boolean not null default false,
  observacoes text,
  criado_em text not null
);
create table if not exists ofertas_fornecedor (
  id serial primary key,
  fornecedor_id integer not null references fornecedores(id) on delete cascade,
  nome text not null,
  descricao text,
  link text,
  tipo text,
  material text,
  preco double precision not null default 0,
  qtd_minima integer not null default 1,
  imagem_url text,
  foto_mime text,
  foto bytea,
  foto_versao integer not null default 0,
  criado_em text not null
);
create index if not exists ofertas_fornecedor_idx on ofertas_fornecedor(fornecedor_id);
create table if not exists pedidos_compra (
  id serial primary key,
  fornecedor_id integer not null references fornecedores(id) on delete cascade,
  oferta_id integer references ofertas_fornecedor(id) on delete set null,
  descricao text not null,
  quantidade integer not null,
  valor_total double precision not null,
  frete double precision not null default 0,
  data text not null,
  previsao text,
  status text not null default 'pedido',
  rastreio text,
  observacao text,
  recebido_em text,
  produto_id integer,
  criado_em text not null
);
create index if not exists pedidos_compra_status_idx on pedidos_compra(status);
create table if not exists gravacoes (
  id serial primary key,
  roteiro_id text not null unique,
  mime text not null,
  bytes bytea not null,
  segundos double precision,
  criada_em text not null
);
alter table fornecedores add column if not exists link_compra text;
alter table empresas add column if not exists link_avaliacao text;
create table if not exists visitas (
  id serial primary key,
  place_id text not null,
  nome_empresa text not null,
  data text not null,
  resultado text not null,
  notas text,
  valor double precision,
  lat double precision,
  lng double precision,
  empresa_id integer,
  criada_em text not null
);
create index if not exists visitas_place_idx on visitas(place_id);
create table if not exists assinaturas (
  id serial primary key,
  nome text not null,
  whatsapp text not null,
  email text,
  negocio text,
  forma text not null default 'pix',
  valor double precision not null,
  status text not null default 'pendente',
  pago_em text,
  vence_em text,
  painel_url text,
  observacao text,
  criado_em text not null
);
create index if not exists assinaturas_status_idx on assinaturas(status);
`;
