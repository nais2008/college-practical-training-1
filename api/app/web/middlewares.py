import json
import typing
from http import HTTPStatus

from aiohttp.web_exceptions import HTTPException, HTTPUnprocessableEntity
from aiohttp.web_middlewares import middleware
from aiohttp_apispec import validation_middleware

from app.web.utils import error_json_response

if typing.TYPE_CHECKING:
    from app.web.app import Application, Request

__all__ = ["setup_middlewares"]


HTTP_ERROR_CODES = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "not_implemented",
    409: "conflict",
    429: "too_many_requests",
    500: "internal_server_error",
}


@middleware
async def error_handling_middleware(request: "Request", handler):
    try:
        response = await handler(request)
    except HTTPUnprocessableEntity as e:
        return error_json_response(
            http_status=400,
            status=HTTP_ERROR_CODES[400],
            message=e.reason,
            data=json.loads(e.text),
        )
    except HTTPException as e:
        message = e.reason or str(e)
        status_phrase = (
            HTTPStatus(e.status).phrase
            if e.status in HTTPStatus._value2member_map_
            else None
        )
        text = (e.text or "").strip()

        if text and message == status_phrase:
            try:
                payload = json.loads(text)
            except (TypeError, ValueError):
                payload = None

            if isinstance(payload, dict):
                detail = payload.get("message") or payload.get("error")
                if detail:
                    message = str(detail)
            elif len(text) <= 500 and not text.startswith("<"):
                message = text

        return error_json_response(
            http_status=e.status,
            status=HTTP_ERROR_CODES.get(
                e.status,
                "http_error",
            ),
            message=message,
        )
    except Exception as e:
        request.app.logger.error("Exception", exc_info=e)
        return error_json_response(
            http_status=500,
            status="internal server error",
            message=str(e),
        )

    return response


def setup_middlewares(app: "Application"):
    app.middlewares.append(error_handling_middleware)
    app.middlewares.append(validation_middleware)
