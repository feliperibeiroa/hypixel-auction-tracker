"""Cache local dos leilões do SkyBlock + busca por nome.

A API do Hypixel não filtra por nome: só devolve páginas de ~1000 leilões.
Então baixamos todas as páginas periodicamente e filtramos aqui.
"""
import asyncio
import re
import time
import unicodedata

import locale

import httpx

AUCTIONS_URL = "https://api.hypixel.net/v2/skyblock/auctions"
_COLOR_CODES = re.compile(r"§.")
PET_RE = re.compile(r"\[Lvl\s*(\d+)\]\s*(.+)", re.IGNORECASE)


locale.setlocale(locale.LC_ALL, '')

def normalizar(texto: str) -> str:
    """minúsculas, sem códigos de cor (§a) e sem acentos."""
    texto = _COLOR_CODES.sub("", texto)
    texto = unicodedata.normalize("NFKD", texto)
    return "".join(c for c in texto if not unicodedata.combining(c)).casefold()

def normalizar_valor(valor : int) -> str:
    return locale.currency(valor, grouping=True)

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

    def isPet(self, name: str) -> int | None:
        pet = PET_RE.search(name)
        return int(pet.group(1)) if pet else None


    def isWorthBuying(self, leiloes: list[dict]) -> list[dict]:
        precos = []

        for leilao in leiloes:
            print(leilao)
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

            isPet = self.isPet(a["item_name"])

            if(isPet != None):
                a["level"] = isPet

            achados.append(a)

        achados_pets = self.isWorthBuying(achados)

        return achados_pets[:limite]
