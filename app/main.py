import asyncio
import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI

from app.api.routes import auctions, health, items
from app.core.config import settings
from app.services.hypixel import AuctionCache

log = logging.getLogger("uvicorn.error")


async def _loop_atualizacao(cache: AuctionCache):
    while True:
        try:
            await cache.atualizar()
            log.info("Cache de leilões atualizado: %d itens", len(cache.leiloes))
        except Exception as e:  # mantém o cache antigo e tenta de novo
            log.warning("Falha ao atualizar leilões: %s", e)
        await asyncio.sleep(settings.hypixel_refresh_seconds)


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with httpx.AsyncClient(timeout=20) as client:
        app.state.cache = AuctionCache(client)
        tarefa = asyncio.create_task(_loop_atualizacao(app.state.cache))
        yield
        tarefa.cancel()


app = FastAPI(title=settings.app_name, debug=settings.debug, lifespan=lifespan)

app.include_router(health.router)
app.include_router(items.router)
app.include_router(auctions.router)


@app.get("/")
def raiz():
    return {"mensagem": f"Bem-vindo ao {settings.app_name}!"}
