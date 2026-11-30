from fastapi import APIRouter, HTTPException, status

from app.schemas.item import Item, ItemCreate

router = APIRouter(prefix="/items", tags=["items"])

# Armazenamento em memória (troque por um banco de dados depois)
_db: dict[int, Item] = {}
_next_id = 1


@router.get("/", response_model=list[Item])
def listar_items():
    return list(_db.values())


@router.get("/{item_id}", response_model=Item)
def obter_item(item_id: int):
    if item_id not in _db:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item não encontrado")
    return _db[item_id]


@router.post("/", response_model=Item, status_code=status.HTTP_201_CREATED)
def criar_item(dados: ItemCreate):
    global _next_id
    item = Item(id=_next_id, **dados.model_dump())
    _db[_next_id] = item
    _next_id += 1
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def remover_item(item_id: int):
    if _db.pop(item_id, None) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item não encontrado")
