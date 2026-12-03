export type Auction = {
  uuid: string;
  item_name: string;
  tier: string;
  categoria: string;
  worth_buying: boolean;
  bin: boolean;
  preco: string; // já formatado pela API
  termina_em: number; // timestamp em ms
  comando: string; // ex.: "/viewauction <uuid>"
  segundo_preco?: string; // opcional: preço do 2º mais barato (se a API enviar)
};

export type SearchResponse = {
  total_em_cache: number;
  atualizado_em: number | null; // segundos (epoch)
  resultados: Auction[];
};

export type Filters = {
  nome: string;
  bin: boolean;
  tier: string;
  ordenar: "preco" | "termino";
  limite: number;
};
