FROM python:3.11-slim

COPY --from=ghcr.io/astral-sh/uv:0.10.0 /uv /uvx /bin/

WORKDIR /workspace

COPY shared/ ./shared/
COPY notification/pyproject.toml notification/uv.lock ./notification/

RUN uv sync --project notification --frozen --no-dev

COPY notification/ ./notification/

WORKDIR /workspace/notification

CMD ["/workspace/notification/.venv/bin/python", "-m", "notification.worker"]
