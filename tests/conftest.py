# tests/conftest.py
import pytest

import app.services.hypixel as hypixel


class FakeRedis:
    """Redis de mentira: guarda tudo num dicionário."""

    def __init__(self):
        self.dados: dict[str, str] = {}

    async def set(self, chave, valor, ex=None):
        self.dados[chave] = valor

    async def get(self, chave):
        return self.dados.get(chave)


@pytest.fixture(autouse=True)
def redis_falso(monkeypatch):
    fake = FakeRedis()
    monkeypatch.setattr(hypixel, "r", fake)
    return fake