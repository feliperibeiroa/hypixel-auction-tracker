"""Cache local dos leilões do SkyBlock + busca por nome.

A API do Hypixel não filtra por nome: só devolve páginas de ~1000 leilões.
Então baixamos todas as páginas periodicamente e filtramos aqui.
"""
import asyncio
import re
import time
import unicodedata
import heapq
from collections import defaultdict
from typing import Callable
import json
import redis.asyncio as redis

import httpx

from app.core.config import settings


AUCTIONS_URL = "https://api.hypixel.net/v2/skyblock/auctions"
_COLOR_CODES = re.compile(r"§.")
PET_RE = re.compile(r"\[Lvl\s*(\d+)\]\s*(.+)", re.IGNORECASE)

r = redis.from_url(settings.redis_url, decode_responses=True)


def normalizar(texto: str) -> str:
    """minúsculas, sem códigos de cor (§a) e sem acentos."""
    texto = _COLOR_CODES.sub("", texto)
    texto = unicodedata.normalize("NFKD", texto)
    return "".join(c for c in texto if not unicodedata.combining(c)).casefold()

def normalizar_valor(valor: int) -> str:
    """1500000 -> '1.500.000' (independe do locale do sistema)."""
    return f"{int(valor):,}".replace(",", ".")

def preco_atual(leilao: dict) -> str:
    if leilao.get("bin"):
        return normalizar_valor(leilao.get("starting_bid", 0))
    return normalizar_valor(leilao.get("highest_bid_amount") or leilao.get("starting_bid", 0))


class AuctionCache:
    def __init__(self, client: httpx.AsyncClient, concorrencia: int = 5):
        self.client = client
        self._sem = asyncio.Semaphore(concorrencia)
        self.leiloes: list[dict] = []
        self.atualizado_em: float | None = None

    async def _pagina(self, n: int) -> dict:
        async with self._sem:
            r = await self.client.get(AUCTIONS_URL, params={"page": n})
            r.raise_for_status()
            return r.json()

    async def atualizar(self) -> None:
        primeira = await self._pagina(0)
        total = primeira.get("totalPages", 1)
        resto = await asyncio.gather(*(self._pagina(p) for p in range(1, total)))

        novos: list[dict] = []
        for pagina in [primeira, *resto]:
            for a in pagina.get("auctions", []):
                a["_nome_norm"] = normalizar(a.get("item_name", ""))
                novos.append(a)

        # troca atômica: se algo falhar acima, o cache antigo continua valendo
        self.leiloes = novos
        self.atualizado_em = time.time()
        await self.salvarBoasCompras(novos)

    def top_por_item(
        self,
        leiloes: list[dict],
        n: int = 2,
        chave: Callable[[dict], str] = lambda a: a["_nome_norm"],
        preco: Callable[[dict], int] = lambda a: a["starting_bid"],
    ) -> dict[str, list[dict]]:
        grupos: dict[str, list[dict]] = defaultdict(list)
        for a in leiloes:
            grupos[chave(a)].append(a)

        return grupos

    def reduzir(self, a: dict) -> dict:
        return {
            "uuid": a["uuid"],
            "item_name": a["item_name"],
            "tier": a.get("tier", ""),
            "bin": a.get("bin", False),
            "preco": a.get("starting_bid"),
            "end": a.get("end", 0),
        }

    def verificar_boas_compras(self, leiloes:dict[str, list[dict]])-> list[dict]:
        lista_leiloes_validos = []
        for grupos in leiloes.values():
            if len(grupos) < 2:          # sem um segundo leilão não há com o que comparar
                continue
            barato, segundo = heapq.nsmallest(2, grupos, key=lambda a: a["starting_bid"])
            if segundo["starting_bid"] > barato["starting_bid"] * 1.8:
                lista_leiloes_validos.append(barato)

        return lista_leiloes_validos


    async def salvarBoasCompras(self, leiloes:list[dict]) -> None:
        TIERS = ["EPIC", "LEGENDARY", "MYTHIC", "DIVINE"]
        VALID_VALUE = 3000000

        nomes_invalidos = {
            a["_nome_norm"]
            for a in leiloes
            if a.get("bin")
            and a.get("tier") in TIERS
            and a.get("starting_bid", 0) < VALID_VALUE
        }

        filtrados = list(filter(
            lambda a: a.get("bin")
                      and a.get("tier") in TIERS
                      and a.get("starting_bid", 0) >= VALID_VALUE
                      and a.get("_nome_norm") not in nomes_invalidos,
            leiloes,
        ))

        filtrados.sort(key=lambda a: (a["item_name"], a.get("starting_bid")))

        itens_sortidos = self.top_por_item(filtrados)

        itens_para_comprar = self.verificar_boas_compras(itens_sortidos)

        await r.set("leiloes", json.dumps(itens_para_comprar))



    def isPet(self, name: str) -> int | None:
        pet = PET_RE.search(name)
        return int(pet.group(1)) if pet else None


    def isWorthBuying(self, leiloes: list[dict]) -> list[dict]:
        precos = []

        for leilao in leiloes:
            level = self.isPet(leilao["item_name"])

            if level is None:
                continue

            preco_obj = leilao

            preco_obj["level"] = level

            preco_obj["preco"] = leilao["starting_bid"]

            precos.append(preco_obj)

        if not precos:
            return []

        precos_sorted = sorted(precos,key= lambda a: a["preco"])

        maior_leilao = next((leilao for leilao in precos_sorted if leilao["level"] > 95), precos_sorted[-1])
        razao = 2
        for leilao in precos_sorted:
             preco_controle = leilao["preco"] * razao
             if leilao["level"] >= 60 and maior_leilao["preco"] > preco_controle:
                leilao["worth_buying"] = True
             else:
                 leilao["worth_buying"] = False

        return precos_sorted

    def buscar(
        self,
        nome: str,
        *,
        somente_bin: bool = False,
        preco_max: int | None = None,
        tier: str | None = None,
        ordenar: str = "preco",
        limite: int = 20,
    ) -> list[dict]:
        termos = normalizar(nome).split()
        agora_ms = time.time() * 1000
        pets: list[dict] = []
        outros: list[dict] = []
        achados = []
        for a in self.leiloes:
            if not all(t in a["_nome_norm"] for t in termos):
                continue
            if somente_bin and not a.get("bin"):
                continue
            if tier and a.get("tier", "").upper() != tier.upper():
                continue
            if a.get("end", agora_ms + 1) <= agora_ms:
                continue

            nivel = self.isPet(a["item_name"])

            if nivel is None:
                a["worth_buying"] = False      # a regra de boa compra é só para pets
                outros.append(a)
            else:
                a["level"] = nivel
                pets.append(a)

        achados = self.isWorthBuying(pets) + outros
        
        return achados[:limite]
