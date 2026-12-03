
import json
import redis.asyncio as redis

from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request

from app.schemas.auction import AuctionOut, AuctionSearchOut
from app.services.hypixel import preco_atual

from app.core.config import settings


router = APIRouter(prefix="/auctions", tags=["auctions"])

r = redis.from_url(settings.redis_url, decode_responses=True)


@router.get("/search", response_model=AuctionSearchOut)
def buscar_leiloes(
    request: Request,
    nome: str = Query(min_length=2, description="Ex.: 'hyperion' ou 'aspect end'"),
    bin: bool = Query(False, description="Somente Buy It Now"),
    preco_max: int | None = Query(None, ge=0),
    tier: str | None = Query(None, description="COMMON, RARE, EPIC, LEGENDARY..."),
    ordenar: Literal["preco", "termino"] = "preco",
    limite: int = Query(20, ge=1, le=100),
):
    cache = request.app.state.cache
    if cache.atualizado_em is None:
        raise HTTPException(503, "Cache de leilões ainda carregando, tente em instantes")

    achados = cache.buscar(
        nome, somente_bin=bin, preco_max=preco_max, tier=tier,
        ordenar=ordenar, limite=limite,
    )
    return AuctionSearchOut(
        total_em_cache=len(cache.leiloes),
        atualizado_em=cache.atualizado_em,
        resultados=[
            AuctionOut(
                uuid=a["uuid"],
                item_name=a["item_name"],
                tier=a.get("tier", ""),
                categoria=a.get("category", ""),
                worth_buying= a.get("worth_buying", ""),
                bin=a.get("bin", False),
                preco=preco_atual(a),
                termina_em=a.get("end", 0),
                comando=f"/viewauction {a['uuid']}",
            )
            for a in achados
        ],
    )

@router.get("/itensParaComprar")
async def buscar_itens(request: Request):

    cache = request.app.state.cache
    if cache.atualizado_em is None:
        raise HTTPException(503, "Cache de leilões ainda carregando, tente em instantes")

    bruto = await r.get("leiloes")
    lista = json.loads(bruto) if bruto else []

    lista.sort(key=lambda a: a["starting_bid"])
    
    return AuctionSearchOut(
        total_em_cache=len(cache.leiloes),
        atualizado_em=cache.atualizado_em,
        resultados=[
            AuctionOut(
                uuid=a["uuid"],
                item_name=a["item_name"],
                tier=a.get("tier", ""),
                categoria=a.get("category", ""),
                worth_buying= a.get("worth_buying", True),
                bin=a.get("bin", False),
                preco=preco_atual(a),
                termina_em=a.get("end", 0),
                comando=f"/viewauction {a['uuid']}",
            )
            for a in lista
        ],
    )