import math

from aiohttp.web import Response, json_response as aiohttp_json_response

__all__ = [
    "error_json_response",
    "json_response",
]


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
