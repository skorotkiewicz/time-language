"""Serve local Time Language translations over the OpenAI Chat Completions API."""

import argparse
import asyncio
from contextlib import asynccontextmanager
from pathlib import Path
from time import time
from typing import Literal
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from time_language_model import DEFAULT_BASE, DEFAULT_RUN, MAX_INPUT_LENGTH, ROOT, LocalTranslator


MODEL_ID = "time-language"
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8000


class TextPart(BaseModel):
    type: Literal["text"]
    text: str


class ChatMessage(BaseModel):
    role: str
    content: str | list[TextPart] | None = None


class ChatRequest(BaseModel):
    model: str
    messages: list[ChatMessage] = Field(max_length=64)
    stream: bool = False


def api_error(message, *, status=400, param=None, code=None):
    return JSONResponse(
        {"error": {"message": message, "type": "invalid_request_error", "param": param, "code": code}},
        status_code=status,
    )


def create_app(load_model=LocalTranslator, *, frontend=None):
    @asynccontextmanager
    async def lifespan(app):
        app.state.translator = await run_in_threadpool(load_model)
        app.state.inference = asyncio.Lock()
        app.state.created = int(time())
        yield

    app = FastAPI(title="Time Language API", lifespan=lifespan)

    @app.exception_handler(RequestValidationError)
    async def invalid_body(_request, exc):
        issue = exc.errors()[0]
        param = ".".join(map(str, issue["loc"][1:])) or None
        return api_error(issue["msg"], param=param)

    @app.get("/v1/models")
    async def models():
        return {
            "object": "list",
            "data": [{"id": MODEL_ID, "object": "model", "created": app.state.created, "owned_by": "local"}],
        }

    @app.post("/v1/chat/completions")
    async def completions(body: ChatRequest, request: Request):
        if body.model != MODEL_ID:
            return api_error("Unknown model.", status=404, param="model", code="model_not_found")
        if body.stream:
            return api_error("Use non-streaming chat completions.", param="stream")
        message = next((message for message in reversed(body.messages) if message.role == "user"), None)
        content = message.content if message else None
        english = " ".join(part.text for part in content) if isinstance(content, list) else (content or "")
        english = english.strip()
        if not 0 < len(english) <= MAX_INPUT_LENGTH:
            return api_error(f"Send a user message of 1–{MAX_INPUT_LENGTH} characters.", param="messages")

        async with app.state.inference:
            if await request.is_disconnected():
                return Response(status_code=499)
            mode, rewrite, result = await run_in_threadpool(app.state.translator.translate, english)

        return {
            "id": f"chatcmpl-{uuid4().hex}",
            "object": "chat.completion",
            "created": int(time()),
            "model": MODEL_ID,
            "choices": [{
                "index": 0,
                "message": {"role": "assistant", "content": result["time"] or "UNSUPPORTED"},
                "finish_reason": "stop",
            }],
            "time_language": {
                "status": result["status"],
                "approximate": mode == "gist" and result["status"] == "ok",
                "rewrite": rewrite,
            },
        }

    if frontend is not None and (frontend / "index.html").is_file():
        # app.mount("/", StaticFiles(directory=frontend, html=True), name="frontend")
        static = StaticFiles(directory=frontend, html=True)
        # Vite builds for the GitHub Pages project path.
        app.mount("/time-language", static, name="frontend-pages")
        app.mount("/", static, name="frontend")

    return app


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default=DEFAULT_HOST, help=f"listen address (default: {DEFAULT_HOST})")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help=f"listen port (default: {DEFAULT_PORT})")
    parser.add_argument("--base", type=Path, default=DEFAULT_BASE)
    parser.add_argument("--run", type=Path, default=DEFAULT_RUN)
    args = parser.parse_args()

    import uvicorn

    uvicorn.run(
        create_app(lambda: LocalTranslator(args.base, args.run), frontend=ROOT / "dist"),
        host=args.host,
        port=args.port,
    )


if __name__ == "__main__":
    main()
