import asyncio

import pytest
from langchain_core.messages import AIMessage
from upievals.data import load_ledger

from fake import mAnswerSql, mAuditSql, mGrocerySql, mQuestion, mRight, said, scripted, sql
from upijudge.check import ungrounded
from upijudge.graph import ask, build_graph, mAbstainMessage
from upijudge.models import State
from upijudge.sql import mDataDir, run_sql

mRows = load_ledger(mDataDir / "ledger.jsonl")


def run(*script: AIMessage) -> State:
    graph = build_graph(scripted(*script), mRows)
    return asyncio.run(ask(graph, mQuestion))


def test_correct_answer_passes_first_try() -> None:
    state = run(sql(mAnswerSql), mRight, sql(mAuditSql))
    assert (state.verdict, state.value, state.attempts, state.reasons) == ("pass", 10386, 1, [])
    assert state.rows == [[10386]]


def test_hallucinated_number_fails_grounding_and_retry_fixes_it() -> None:
    made_up = said("You spent ₹10,386 on food delivery across 27 orders in September 2026.", 10386)
    state = run(sql(mAnswerSql), made_up, sql(mAuditSql), sql(mAnswerSql), mRight, sql(mAuditSql))
    assert (state.verdict, state.value, state.attempts) == ("pass", 10386, 2)
    assert state.answer == "You spent ₹10,386 on food delivery in September 2026."


def test_recompute_disagreeing_twice_abstains() -> None:
    state = run(sql(mAnswerSql), mRight, sql(mGrocerySql), sql(mAnswerSql), mRight, sql(mGrocerySql))
    assert (state.verdict, state.value, state.answer, state.attempts) == ("abstain", None, mAbstainMessage, 2)
    assert state.reasons == ["an independent query got 10821 but the answer says 10386"]


def test_refused_sql_counts_as_a_judge_fail() -> None:
    state = run(sql("DELETE FROM ledger"), sql("SELECT 1; DROP TABLE ledger"))
    assert (state.verdict, state.value, state.attempts) == ("abstain", None, 2)
    assert state.reasons[0].startswith("the answer's query was refused: only one statement may run")


@pytest.mark.parametrize("text", [
    "DELETE FROM ledger",
    "DROP TABLE ledger",
    "SELECT 1; SELECT 2",
    "SELECT * FROM ledger; DELETE FROM ledger",
    "WITH doomed AS (SELECT id FROM ledger) DELETE FROM ledger WHERE id IN (SELECT id FROM doomed)",
    "PRAGMA query_only = OFF",
])
def test_non_select_sql_is_refused(text: str) -> None:
    with pytest.raises(ValueError):
        run_sql(mRows, text)
    assert run_sql(mRows, "SELECT COUNT(*) FROM ledger;") == [[293]]


def test_grounding_ignores_numbers_from_the_question() -> None:
    question = "How many payments over ₹2,000 did I make in November 2026?"
    assert ungrounded("In November 2026 you made 7 payments over ₹2,000.", question, [[7]]) == []
    assert ungrounded("You made 7 payments over ₹2,000, the largest ₹2,500.", question, [[7]]) == [2500]
    assert ungrounded("Your net was ₹3,000.50 less.", "What is my net?", [[-3001]]) == []
