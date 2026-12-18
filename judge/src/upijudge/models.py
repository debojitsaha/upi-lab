from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

type Cell = int | float | str | None
type Verdict = Literal["pass", "fail", "abstain"]


class SqlDraft(BaseModel):
    sql: str = Field(
        description="one read-only SQLite SELECT (or WITH ... SELECT) whose first row and column is the answer"
    )


class AnswerDraft(BaseModel):
    answer: str = Field(description="a short answer that uses only numbers from the query result")
    value: int | float | str = Field(
        description="the final value: a bare number with no currency sign or commas, or a name"
    )


class State(BaseModel):
    question: str
    sql: str = ""
    rows: list[list[Cell]] = []
    error: str | None = None
    answer: str = ""
    value: int | float | str | None = None
    verdict: Verdict | None = None
    reasons: list[str] = []
    attempts: int = 0


class AskRequest(BaseModel):
    question: str


class AskData(BaseModel):
    answer: str
    value: int | float | str | None
    verdict: Verdict | None
    sql: str
    judge_reasons: list[str]
    attempts: int


class Envelope(BaseModel):
    success: bool
    data: AskData | None
    message: str
    trace_id: str
    timestamp: datetime
