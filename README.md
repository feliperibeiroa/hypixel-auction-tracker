# Meu Projeto FastAPI

## Setup
```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

## Rodar
```bash
uvicorn app.main:app --reload
```
- API: http://127.0.0.1:8000
- Docs (Swagger): http://127.0.0.1:8000/docs

## Testes
```bash
pytest
```
