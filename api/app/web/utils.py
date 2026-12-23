import uuid
from pathlib import Path
from typing import Any

from aiohttp.multipart import BodyPartReader
from aiohttp.web import Response, json_response as aiohttp_json_response
from pydantic import BaseModel

__all__ = [
    "delete_file",
    "error_json_response",
    "json_response",
    "save_file",
    "save_image",
]

UPLOADS_DIR = Path("uploads")

IMAGE_SIGNATURES = {
    b"\x89PNG\r\n\x1a\n": ".png",
    b"\xff\xd8\xff": ".jpg",
    b"GIF87a": ".gif",
    b"GIF89a": ".gif",
}


def json_response(
    data: Any = None,
    status: str = "ok",
    meta: dict | None = None,
    http_status: int = 200,
) -> Response:
    if isinstance(data, BaseModel):
        data = data.model_dump(mode="json")

    payload: dict = {
        "status": status,
        "data": {} if data is None else data,
    }

    if meta is not None:
        payload["meta"] = meta

    return aiohttp_json_response(
        data=payload,
        status=http_status,
    )


def error_json_response(
    http_status: int,
    status: str = "error",
    message: str | None = None,
    data: dict | None = None,
) -> Response:
    return aiohttp_json_response(
        status=http_status,
        data={
            "status": status,
            "message": message,
            "data": data or {},
        },
    )


async def save_file(
    field: BodyPartReader,
    directory: str = "files",
    max_size: int = 10 * 1024 * 1024,
) -> tuple[str, int]:
    if not field.filename:
        raise ValueError("File was not provided")

    uploads_path = UPLOADS_DIR / directory
    uploads_path.mkdir(parents=True, exist_ok=True)

    extension = Path(field.filename).suffix.lower()
    filename = f"{uuid.uuid4().hex}{extension}"
    file_path = uploads_path / filename

    size = 0

    try:
        with file_path.open("wb") as file:
            while chunk := await field.read_chunk():
                size += len(chunk)

                if size > max_size:
                    raise ValueError("File is too large")

                file.write(chunk)
    except Exception:
        file_path.unlink(missing_ok=True)
        raise

    return file_path.as_posix(), size


async def save_image(
    field: BodyPartReader,
    directory: str = "images",
    max_size: int = 5 * 1024 * 1024,
) -> str:
    if not field.filename:
        raise ValueError("Image was not provided")

    uploads_path = UPLOADS_DIR / directory
    uploads_path.mkdir(parents=True, exist_ok=True)

    header = await field.read_chunk(size=16)

    if header.startswith(b"RIFF") and header[8:12] == b"WEBP":
        extension = ".webp"
    else:
        extension = next(
            (
                image_extension
                for signature, image_extension in IMAGE_SIGNATURES.items()
                if header.startswith(signature)
            ),
            None,
        )

    if extension is None:
        raise ValueError("Unsupported image format")

    filename = f"{uuid.uuid4().hex}{extension}"
    file_path = uploads_path / filename

    size = len(header)

    try:
        with file_path.open("wb") as file:
            file.write(header)

            while chunk := await field.read_chunk():
                size += len(chunk)

                if size > max_size:
                    raise ValueError("Image is too large")

                file.write(chunk)
    except Exception:
        file_path.unlink(missing_ok=True)
        raise

    return file_path.as_posix()


def delete_file(path: str | None) -> None:
    if not path:
        return

    file_path = Path(path)

    if file_path.is_file():
        file_path.unlink()
