from pydantic import BaseModel


class AuctionOut(BaseModel):
    uuid: str
    item_name: str
    tier: str
    categoria: str
    worth_buying: bool
    bin: bool
    preco: str
    termina_em: int  # timestamp em ms
    comando: str     # cole no jogo para abrir o leilão


class AuctionSearchOut(BaseModel):
    total_em_cache: int
    atualizado_em: float | None
    resultados: list[AuctionOut]
