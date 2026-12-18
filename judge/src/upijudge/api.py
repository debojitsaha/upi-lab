from datetime import UTC, datetime
from uuid import uuid4

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from langchain_core.language_models import BaseChatModel
from upievals.data import load_ledger

from upijudge.graph import ask, build_graph
from upijudge.llm import make_model
from upijudge.models import AskData, AskRequest, Envelope
from upijudge.sql import mDataDir


def create_error_response(code: int, details: str) -> JSONResponse:
    body = Envelope(success=False, data=None, message=details, trace_id=str(uuid4()), timestamp=datetime.now(UTC))
    return JSONResponse(body.model_dump(mode="json"), status_code=code)


def create_app(model: BaseChatModel) -> FastAPI:
    graph = build_graph(model, load_ledger(mDataDir / "ledger.jsonl"))
    app = FastAPI(title="upijudge")

    @app.exception_handler(RequestValidationError)
    async def invalid(request: Request, error: RequestValidationError) -> JSONResponse:
        return create_error_response(422, f"invalid request: {error.errors()}")

    @app.post("/ask")
    async def ask_route(body: AskRequest) -> JSONResponse:
        try:
            state = await ask(graph, body.question)
        except ValueError as error:
            return create_error_response(500, str(error))
        data = AskData(answer=state.answer, value=state.value, verdict=state.verdict, sql=state.sql,
                       judge_reasons=state.reasons, attempts=state.attempts)
        message = "answer verified" if state.verdict == "pass" else "answer could not be verified"
        envelope = Envelope(success=True, data=data, message=message, trace_id=str(uuid4()),
                            timestamp=datetime.now(UTC))
        return JSONResponse(envelope.model_dump(mode="json"))

    return app


def main() -> None:
    uvicorn.run(create_app(make_model()))


if __name__ == "__main__":
    main()
