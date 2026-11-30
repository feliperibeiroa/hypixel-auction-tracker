from pydantic import BaseModel, Field


class ItemCreate(BaseModel):
    nome: str = Field(min_length=1, max_length=100)
    preco: float = Field(gt=0)
    descricao: str | None = None


class Item(ItemCreate):
    id: int
