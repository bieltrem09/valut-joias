/**
 * Roteiro completo da visita, do "bom dia" até a venda, numa ordem só.
 * Junta o que mais funcionou nos estilos e nos vídeos analisados:
 * pedir licença, interesse de verdade, cliente presente como prova,
 * perguntas no lugar de argumentos, prova na mão, fechamento com pergunta.
 * Mesmos marcadores das outras falas.
 */
import type { Roteiro } from "./mentora";

export type PassoVisita = Roteiro & {
  fase: string;
  /** O que esse passo precisa conquistar antes de ir para o próximo. */
  objetivo: string;
  /** Respostas prontas para o que o dono costuma dizer nesse ponto. */
  seDisser?: { disse: string; responda: string }[];
};

export const FASES_VISITA = ["Antes de entrar", "Abertura", "Descobrir", "Mostrar o problema", "Mostrar a solução", "Fechar", "Depois do sim"] as const;

export const ROTEIRO_VISITA: PassoVisita[] = [
  {
    id: "visita-preparo",
    fase: "Antes de entrar",
    titulo: "Lição de casa (30 segundos na calçada)",
    tom: "leve",
    quando: "Antes de entrar, no celular.",
    objetivo: "Entrar sabendo a nota, o número de avaliações e quem aparece na frente no Google.",
    fala: "{estabelecimento}: nota {nota}, {avaliacoes} avaliações. Quem aparece primeiro quando pesquiso “{segmento} perto de mim”? Entro num horário calmo, com a placa já configurada no bolso.",
    porque: "Isso é para você, não para falar. Com os números na cabeça, as perguntas da conversa ficam naturais e você não depende de improviso.",
  },
  {
    id: "visita-chegada",
    fase: "Abertura",
    titulo: "Chegada, nomes e licença",
    tom: "leve",
    quando: "Ao entrar, olhando nos olhos.",
    objetivo: "Ganhar permissão para conversar um minuto.",
    fala: "Bom dia! Tudo bem? Qual o seu nome? Prazer, eu sou o {seuNome}, trabalho com o posicionamento das empresas aqui de {cidade} no Google. Prometo ser rapidinho: te roubo um minuto?",
    porque: "Nome dele, nome seu e um pedido pequeno. “Trabalho com posicionamento no Google” soa como especialista, não como mais um vendedor.",
    seDisser: [
      { disse: "Agora não posso", responda: "Sem problema nenhum. Que horário fica mais tranquilo pra você? Passo amanhã depois do almoço?" },
      { disse: "Não tenho interesse", responda: "Tranquilo. Só pra eu entender: vocês já têm algum jeito de pedir avaliação no Google pros clientes ou ainda não?" },
    ],
  },
  {
    id: "visita-elogio",
    fase: "Abertura",
    titulo: "Elogio sincero",
    tom: "leve",
    quando: "Logo depois que ele deixar você falar.",
    objetivo: "Baixar a guarda: você é alguém que gostou do negócio, não um vendedor qualquer.",
    fala: "Antes de tudo, parabéns pelo lugar. Dá pra ver o capricho de vocês aqui. Há quanto tempo o {estabelecimento} existe?",
    porque: "Elogio real abre a conversa, e a pergunta no fim faz o dono falar do que mais gosta: o próprio negócio.",
  },
  {
    id: "visita-interesse",
    fase: "Descobrir",
    titulo: "O que os clientes elogiam",
    tom: "curioso",
    quando: "Enquanto ele conta a história do lugar.",
    objetivo: "Descobrir o ponto forte que você vai usar depois, com as palavras dele.",
    fala: "E quando o cliente sai satisfeito, o que ele mais elogia aqui?",
    porque: "Escute sem cortar. O que ele responder (atendimento, sabor, capricho) é o argumento que você vai devolver mais à frente.",
  },
  {
    id: "visita-cliente",
    fase: "Descobrir",
    titulo: "O cliente que está ali (se tiver)",
    tom: "curioso",
    quando: "Se houver cliente sendo atendido ou no balcão.",
    objetivo: "Ter um elogio dito por alguém de fora, na frente do dono.",
    fala: "E você, tá gostando? Indicaria o {estabelecimento} pra outras pessoas?",
    porque: "O “com certeza” do cliente vale mais que qualquer coisa que você disser. Se não tiver ninguém, pule este passo.",
  },
  {
    id: "visita-situacao",
    fase: "Descobrir",
    titulo: "Como é hoje",
    tom: "curioso",
    quando: "Depois do elogio.",
    objetivo: "Fazer ele mesmo dizer que quase ninguém deixa avaliação.",
    fala: "E esse cliente que sai elogiando chega a deixar avaliação no Google? Vocês pedem de algum jeito?",
    porque: "Pergunta de situação: a resposta quase sempre é “não” ou “às vezes”. Quem apontou o problema foi ele.",
  },
  {
    id: "visita-conta",
    fase: "Mostrar o problema",
    titulo: "A conta dos clientes perdidos",
    tom: "direto",
    quando: "Depois que ele admitir que não pede avaliação. Fale devagar.",
    objetivo: "Fazer ele ver, com os números dele, quantas avaliações já saíram pela porta.",
    fala: "Quantos clientes passam aqui por dia, mais ou menos? … Então pensa: com uns 20 por dia, em 10 dias são 200 clientes. Vocês têm {avaliacoes} avaliações e estão aqui há muito mais tempo que isso. Quanta avaliação já foi embora sem ninguém pedir?",
    porque: "Troque o 20 pelo número que ele disser. Ver que juntou em anos o que dava para juntar em dias é a necessidade mais clara que existe.",
  },
  {
    id: "visita-pesquisa",
    fase: "Mostrar o problema",
    titulo: "Pesquisa ao vivo",
    tom: "direto",
    quando: "Logo depois que ele admitir que não pede avaliação.",
    objetivo: "Mostrar na tela a diferença entre o que o cliente fala e o que o Google mostra.",
    fala: "Olha só: se alguém pesquisar agora “{segmento} perto de mim”, aparece primeiro quem tem mais avaliação. Vocês têm {avaliacoes}. Com cliente elogiando desse jeito, era pra vocês estarem lá em cima.",
    porque: "Liga o elogio que ele acabou de ouvir com o número do Google. Essa diferença é a necessidade, e ele vê com os próprios olhos.",
  },
  {
    id: "visita-custo",
    fase: "Mostrar o problema",
    titulo: "Quanto custa não fazer nada",
    tom: "curioso",
    quando: "Com ele olhando a tela.",
    objetivo: "Fazer ele imaginar o cliente indo para o concorrente.",
    fala: "Você acha que algum cliente já foi pro concorrente só porque ele aparecia na frente com mais avaliação?",
    porque: "Pergunta em vez de afirmar. O cliente perdido que ele imagina convence mais que qualquer número seu.",
  },
  {
    id: "visita-necessidade",
    fase: "Mostrar o problema",
    titulo: "Ele pede a solução",
    tom: "curioso",
    quando: "Quando ele concordar.",
    objetivo: "Ouvir dele que ajudaria.",
    fala: "E se o cliente que sai satisfeito {momento} conseguisse avaliar em cinco segundos, sem procurar nada, ajudaria vocês?",
    porque: "O “ajudaria” sai da boca dele. A partir daqui você não está vendendo, está atendendo um pedido.",
  },
  {
    id: "visita-placa",
    fase: "Mostrar a solução",
    titulo: "A placa, igual à maquininha",
    tom: "leve",
    quando: "Logo depois do “ajudaria”.",
    objetivo: "Fazer ele entender em dois segundos como funciona.",
    fala: "É exatamente isso que essa plaquinha faz. Funciona igual à maquininha de cartão: o cliente aproxima o celular, sem aplicativo, e já abre a avaliação do {estabelecimento}. Quem não tem aproximação aponta a câmera no QR code. Olha a qualidade: acrílico que não arranha, com adesivo atrás pra fixar onde você quiser.",
    porque: "Comparar com algo que ele usa todo dia tira o medo de tecnologia. Só agora a placa aparece, como resposta ao que ele pediu.",
  },
  {
    id: "visita-teste",
    fase: "Mostrar a solução",
    titulo: "Teste na mão (e primeira avaliação)",
    tom: "leve",
    quando: "Com a placa no balcão.",
    objetivo: "Prova ao vivo, no celular dele ou do cliente.",
    fala: "Pega seu celular e encosta aqui… viu? Abriu direto. Se tiver cliente aqui, pede pra ele: aproxima e deixa as estrelas. Pronto, primeira avaliação pela plaquinha.",
    porque: "O produto funcionando, no lugar dele, gerando avaliação de verdade, é a prova mais forte que existe.",
  },
  {
    id: "visita-preco",
    fase: "Fechar",
    titulo: "Preço com retorno",
    tom: "direto",
    quando: "Depois do teste, ou quando ele perguntar.",
    objetivo: "Mostrar o preço comparado com o retorno, não com o bolso.",
    fala: "Ela fica R$ {preco}, pagamento único, sem mensalidade. Pensa comigo: se trouxer um cliente novo por mês pelo Google, já se pagou. E fica aqui pedindo avaliação por vocês todo dia.",
    porque: "Preço claro e logo em seguida o retorno. “Um cliente por mês” é tão pouco que ele conclui sozinho que vale.",
    seDisser: [
      { disse: "Tá caro", responda: "Entendo. Caro comparado com o quê? Com outra placa ou com o valor que você tinha imaginado? Lembra: é uma vez só, e um cliente novo já paga." },
      { disse: "Vou pensar", responda: "Claro. Posso ser sincero? Tenho a sensação de que alguma coisa ainda não te convenceu. O que foi?" },
      { disse: "Preciso falar com meu sócio", responda: "Perfeito. O que você acha que é mais importante pra ele? Se quiser, eu volto num horário em que ele esteja e mostro pros dois." },
      { disse: "Me manda no WhatsApp", responda: "Mando sim! Pra eu mandar o que importa: o que é mais importante pra você, aparecer mais no Google ou melhorar a nota?" },
    ],
  },
  {
    id: "visita-fechar",
    fase: "Fechar",
    titulo: "A pergunta que fecha",
    tom: "direto",
    quando: "Com ele concordando. Depois de perguntar, fique em silêncio.",
    objetivo: "Assumir a venda com naturalidade.",
    fala: "Faz sentido você ter isso pra não deixar mais nenhum cliente sair sem avaliar? Então vamos fazer a instalação agora: prefere que eu coloque aqui no caixa ou perto da porta?",
    porque: "Pergunta se faz sentido, assume a venda e oferece duas opções de lugar em vez de “quer ou não quer”.",
    seDisser: [
      { disse: "Hesitou ou ficou em silêncio", responda: "Me fala uma coisa: se a gente se acertar no valor, tem algum outro motivo que te impediria de ficar com a placa hoje?" },
      { disse: "Agora não é prioridade", responda: "Faz sentido. O que precisaria mudar aqui pra ter mais avaliação virar prioridade?" },
    ],
  },
  {
    id: "visita-depois",
    fase: "Depois do sim",
    titulo: "Instalação, frase pronta e indicação",
    tom: "leve",
    quando: "Pagamento feito, placa no lugar.",
    objetivo: "Sair como parceiro e já com a próxima venda engatilhada.",
    fala: "Fechou! Quando entregar a conta, é só falar: “se gostou, avalia a gente ali”. Qualquer coisa com a placa me chama que eu resolvo. E você conhece outro comerciante aqui perto que ia gostar disso?",
    porque: "A frase pronta faz a placa funcionar desde o primeiro dia. Pedir indicação na hora do sim é quando o dono está mais disposto a ajudar.",
  },
];
