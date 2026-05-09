import os
import uuid

import magic
from fastapi import HTTPException, UploadFile, status

from app.core.config import settings


ALLOWED_MIMES = {"image/jpeg", "image/png", "image/webp"}
MIME_TO_EXT = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
MAX_BYTES = 2 * 1024 * 1024


async def save_image(file: UploadFile) -> str:
    content = await file.read(MAX_BYTES + 1)
    if len(content) > MAX_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds 2MB limit",
        )

    mime = magic.from_buffer(content, mime=True)
    if mime not in ALLOWED_MIMES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"File type not allowed. Detected: {mime}. Accepted: JPEG, PNG, WebP",
        )

    filename = f"{uuid.uuid4()}{MIME_TO_EXT[mime]}"
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    with open(os.path.join(settings.UPLOAD_DIR, filename), "wb") as image_file:
        image_file.write(content)
    return filename


def delete_image(filename: str | None) -> None:
    if not filename:
        return

    path = os.path.join(settings.UPLOAD_DIR, filename)
    if os.path.isfile(path):
        os.remove(path)
