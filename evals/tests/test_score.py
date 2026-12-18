import pytest
from upiparse import Bank, Direction

from upievals.models import Category, LedgerRow, Question, Trap
from upievals.score import Tagger, format_qa_report, format_tag_report, score_qa, score_tagger


def row(key: str, category: Category, traps: list[Trap]) -> LedgerRow:
    return LedgerRow(id=key, date="2026-10-01", amount=100, direction=Direction.DEBIT, bank=Bank.KOTAK,
                     narration=key, merchant=None, person=None, category=category, traps=traps)


# narration is the row id, so a tagger can look the truth up
mRows = [
    row("a", Category.FOOD_DELIVERY, []),
    row("b", Category.FOOD_DELIVERY, [Trap.ALT_HANDLE]),
    row("c", Category.GROCERIES, [Trap.SWIGGY_INSTAMART]),
    row("d", Category.RENT, []),
]
mTruth = {r.id: r.category for r in mRows}
mWrong = {Category.FOOD_DELIVERY: Category.GROCERIES, Category.GROCERIES: Category.RENT,
          Category.RENT: Category.FOOD_DELIVERY}

# (tagger, overall (answered, correct, coverage, accuracy), trap accuracy, clean accuracy,
#  food_delivery (predicted, precision, recall))
mCases = [
    pytest.param(lambda n: mTruth[n], (4, 4, 1.0, 1.0), 1.0, 1.0, (2, 1.0, 1.0), id="perfect"),
    pytest.param(lambda n: None, (0, 0, 0.0, None), None, None, (0, None, 0.0), id="abstain"),
    pytest.param(lambda n: mWrong[mTruth[n]], (4, 0, 1.0, 0.0), 0.0, 0.0, (1, 0.0, 0.0), id="wrong"),
]


@pytest.mark.parametrize(("tagger", "overall", "trap", "clean", "food"), mCases)
def test_score_tagger(
    tagger: Tagger,
    overall: tuple[int, int, float, float | None],
    trap: float | None,
    clean: float | None,
    food: tuple[int, float | None, float | None],
) -> None:
    report = score_tagger("t", tagger, mRows)
    stats = report.overall
    assert (stats.rows, stats.answered, stats.correct, stats.coverage, stats.accuracy) == (4, *overall)
    assert (report.trap.rows, report.trap.accuracy) == (2, trap)
    assert (report.clean.rows, report.clean.accuracy) == (2, clean)
    item = next(c for c in report.categories if c.category == Category.FOOD_DELIVERY)
    assert (item.support, item.predicted, item.precision, item.recall) == (2, *food)
    assert len(report.categories) == len(Category)
    assert "food_delivery" in format_tag_report(report)


def test_partial_tagger_splits_trap_and_clean() -> None:
    report = score_tagger("t", lambda n: Category.FOOD_DELIVERY if n in "ab" else None, mRows)
    assert (report.overall.coverage, report.overall.accuracy) == (0.5, 1.0)
    assert (report.trap.answered, report.trap.coverage) == (1, 0.5)
    groceries = next(c for c in report.categories if c.category == Category.GROCERIES)
    assert (groceries.precision, groceries.recall) == (None, 0.0)


mQuestions = [
    Question(id="q1", question="sum", answer=1000, kind="sum", sql=""),
    Question(id="q2", question="avg", answer=409.15, kind="avg", sql=""),
    Question(id="q3", question="who", answer="RAHUL K", kind="argmax", sql=""),
    Question(id="q4", question="merchant", answer="Swiggy", kind="argmax", sql=""),
]

# (answers by question text, correct, answered)
mQaCases = [
    pytest.param({"sum": 1000, "avg": 409.15, "who": "RAHUL K", "merchant": "Swiggy"}, 4, 4, id="exact"),
    pytest.param({"sum": 1001, "avg": 408.2, "who": "rahul k", "merchant": " SWIGGY "}, 4, 4, id="within_tolerance"),
    pytest.param({"sum": 1001.5, "avg": 410.2, "who": "RAHUL", "merchant": "Zomato"}, 0, 4, id="outside_tolerance"),
    pytest.param({"sum": "1000", "avg": None, "who": None, "merchant": None}, 0, 1, id="string_for_number"),
    pytest.param({}, 0, 0, id="abstain"),
]


@pytest.mark.parametrize(("answers", "correct", "answered"), mQaCases)
def test_score_qa(answers: dict[str, float | str | None], correct: int, answered: int) -> None:
    report = score_qa("stub", answers.get, mQuestions)
    assert (report.total, report.answered, report.correct) == (4, answered, correct)
    assert (report.coverage, report.accuracy) == (answered / 4, correct / 4)
    assert "accuracy" in format_qa_report(report)
