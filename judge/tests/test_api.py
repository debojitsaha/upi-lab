from uuid import UUID

from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage

from fake import mAnswerSql, mAuditSql, mGrocerySql, mQuestion, mRight, scripted, sql
from upijudge.api import create_app
from upijudge.graph import mAbstainMessage


def post(*script: AIMessage) -> dict[str, object]:
    client = TestClient(create_app(scripted(*script)))
    response = client.post("/ask", json={"question": mQuestion})
    assert response.status_code == 200
    body: dict[str, object] = response.json()
    assert set(body) == {"success", "data", "message", "trace_id", "timestamp"}
    assert body["success"] is True
    UUID(str(body["trace_id"]))
    return body


def test_ask_returns_envelope_on_pass() -> None:
    body = post(sql(mAnswerSql), mRight, sql(mAuditSql))
    assert body["data"] == {"answer": "You spent ₹10,386 on food delivery in September 2026.", "value": 10386,
                            "verdict": "pass", "sql": mAnswerSql, "judge_reasons": [], "attempts": 1}


def test_ask_returns_envelope_on_abstain() -> None:
    body = post(sql(mAnswerSql), mRight, sql(mGrocerySql), sql(mAnswerSql), mRight, sql(mGrocerySql))
    assert body["data"] == {"answer": mAbstainMessage, "value": None, "verdict": "abstain", "sql": mAnswerSql,
                            "judge_reasons": ["an independent query got 10821 but the answer says 10386"],
                            "attempts": 2}


def test_bad_body_goes_through_create_error_response() -> None:
    response = TestClient(create_app(scripted())).post("/ask", json={})
    assert response.status_code == 422
    assert response.json()["success"] is False
    assert response.json()["data"] is None
