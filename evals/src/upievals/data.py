from pathlib import Path

from upievals.ledger import build_ledger, mSeed
from upievals.models import LedgerRow, Question
from upievals.questions import build_questions

mDataDir = Path(__file__).resolve().parents[2] / "data"


def write_data(directory: Path) -> None:
    rows = build_ledger(mSeed)
    questions = build_questions(rows)
    (directory / "ledger.jsonl").write_text("".join(row.model_dump_json() + "\n" for row in rows))
    (directory / "questions.jsonl").write_text("".join(q.model_dump_json() + "\n" for q in questions))


def load_ledger(path: Path) -> list[LedgerRow]:
    return [LedgerRow.model_validate_json(line) for line in path.read_text().splitlines()]


def load_questions(path: Path) -> list[Question]:
    return [Question.model_validate_json(line) for line in path.read_text().splitlines()]


if __name__ == "__main__":
    write_data(mDataDir)
