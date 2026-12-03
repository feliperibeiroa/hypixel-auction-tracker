from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Meu Projeto FastAPI"
    redis_url: str = "redis://redis:6379/0"
    debug: bool = False
    hypixel_refresh_seconds: int = 60  # o Hypixel atualiza esse cache ~1x/min

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
