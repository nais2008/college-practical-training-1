FROM python:3.11-slim

COPY --from=ghcr.io/astral-sh/uv:0.10.0 /uv /uvx /bin/

WORKDIR /workspace

COPY shared/ ./shared/
COPY api/pyproject.toml api/uv.lock ./api/

RUN uv sync --project api --frozen --no-dev

COPY api/ ./api/

WORKDIR /workspace/api

CMD ["/workspace/api/.venv/bin/python", "main.py"]
