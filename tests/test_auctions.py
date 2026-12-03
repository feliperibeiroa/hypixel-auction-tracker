import asyncio
import time

import httpx
from fastapi.testclient import TestClient

from app.main import app
from app.services.hypixel import AuctionCache, normalizar

FUTURO = int((time.time() + 3600) * 1000)


def _auction(uuid, nome, preco, bin=True, tier="LEGENDARY"):
    return {"uuid": uuid, "item_name": nome, "starting_bid": preco,
            "bin": bin, "tier": tier, "category": "weapon", "end": FUTURO}


PAGINAS = {
    0: {"totalPages": 2, "auctions": [
        _auction("a1", "[Lvl 100] §6Ocelot", 900_000_000),
        _auction("a2", "[Lvl 50] Tiger", 5_000, tier="RARE"),
    ]},
    1: {"totalPages": 2, "auctions": [
        _auction("a3", "[Lvl 100] Ocelot", 800_000_000),
        _auction("a4", "[Lvl 100] Ocelot", 700_000_000, bin=False),
        _auction("a5", "[Lvl 10] Café Épico", 10),
    ]},
}


def _cache():
    def handler(req):
        return httpx.Response(200, json=PAGINAS[int(req.url.params["page"])])

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    cache = AuctionCache(client)
    asyncio.run(cache.atualizar())
    return cache


def test_normalizar():
    assert normalizar("§6Café Épico") == "cafe epico"


def test_cache_junta_todas_as_paginas():
    assert len(_cache().leiloes) == 5


def test_busca_por_nome_ordena_por_preco():
    r = _cache().buscar("ocelot")
    assert [a["uuid"] for a in r] == ["a4", "a3", "a1"]


def test_busca_varios_termos_e_sem_acento():
    c = _cache()
    assert c.buscar("tiger 50")[0]["uuid"] == "a2"
    assert c.buscar("cafe")[0]["uuid"] == "a5"


def test_filtro_bin():
    r = _cache().buscar("ocelot", somente_bin=True)
    assert [a["uuid"] for a in r] == ["a3", "a1"]


def test_endpoint():
    app.state.cache = _cache()
    client = TestClient(app)
    r = client.get("/auctions/search", params={"nome": "ocelot", "bin": True})
    print(r)
    assert r.status_code == 200
    body = r.json()
    assert body["resultados"][0]["comando"] == "/viewauction a3"
    assert len(body["resultados"]) == 2


def test_endpoint_cache_vazio_retorna_503():
    app.state.cache = AuctionCache(httpx.AsyncClient())
    r = TestClient(app).get("/auctions/search", params={"nome": "hyperion"})
    assert r.status_code == 503
