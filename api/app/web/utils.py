import math

from aiohttp.web import Response, json_response as aiohttp_json_response

__all__ = [
    "error_json_response",
    "json_response",
    "pagination_meta",
]

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

MAX_IMAGE_SIZE = 5 * 1024 * 1024


def json_response(
    data: dict | list | None = None,
    status: str = "ok",
    meta: dict | None = None,
) -> Response:
    payload: dict = {
        "status": status,
        "data": {} if data is None else data,
    }
    if meta is not None:
        payload["meta"] = meta
    return aiohttp_json_response(data=payload)


def pagination_meta(page: int, limit: int, total: int) -> dict[str, int]:
    pages = math.ceil(total / limit) if limit else 0
    return {
        "page": page,
        "limit": limit,
        "total": total,
        "pages": pages,
    }


def error_json_response(
    http_status: int,
    status: str = "error",
    message: str | None = None,
    data: dict | None = None,
):
    return aiohttp_json_response(
        status=http_status,
        data={
            "status": status,
            "message": str(message),
            "data": data or {},
        },
    )
