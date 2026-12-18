import pytest
from upiparse import parse

from upievals.data import load_ledger, load_questions, mDataDir, write_data
from upievals.models import Category, LedgerRow, Question
from upievals.questions import open_db

mRows = load_ledger(mDataDir / "ledger.jsonl")
mQuestions = load_questions(mDataDir / "questions.jsonl")


@pytest.mark.parametrize("name", ["ledger.jsonl", "questions.jsonl"])
def test_generator_is_deterministic(tmp_path_factory: pytest.TempPathFactory, name: str) -> None:
    first = tmp_path_factory.mktemp("first")
    second = tmp_path_factory.mktemp("second")
    write_data(first)
    write_data(second)
    assert (first / name).read_bytes() == (second / name).read_bytes()
    assert (first / name).read_bytes() == (mDataDir / name).read_bytes()


@pytest.mark.parametrize("row", mRows, ids=[row.id for row in mRows])
def test_narration_parses_as_its_bank(row: LedgerRow) -> None:
    assert parse(row.narration).bank == row.bank


@pytest.mark.parametrize("question", mQuestions, ids=[q.id for q in mQuestions])
def test_answer_matches_sql(question: Question) -> None:
    assert open_db(mRows).execute(question.sql).fetchone()[0] == question.answer


def test_ledger_shape() -> None:
    assert 250 <= len(mRows) <= 350
    assert 40 <= len(mQuestions) <= 60
    assert {row.category for row in mRows} <= set(Category)
    assert {row.date[:7] for row in mRows} == {"2026-09", "2026-10", "2026-11"}
    assert len({row.id for row in mRows}) == len(mRows)


def test_trap_share() -> None:
    share = sum(1 for row in mRows if row.traps) / len(mRows)
    assert 0.20 <= share <= 0.35
