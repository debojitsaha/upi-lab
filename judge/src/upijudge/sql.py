import re
import sqlite3
from pathlib import Path

from upievals.models import LedgerRow
from upievals.questions import open_db

from upijudge.models import Cell

# upievals installs as a plain wheel, so its own data path points into site-packages; read the repo copy
mDataDir = Path(__file__).resolve().parents[3] / "evals" / "data"
mSelectPattern = re.compile(r"^\s*(select|with)\b", re.IGNORECASE)


def run_sql(rows: list[LedgerRow], sql: str) -> list[list[Cell]]:
    statement = sql.strip().rstrip(";").strip()
    if not mSelectPattern.match(statement):
        raise ValueError(f"only a single SELECT or WITH ... SELECT may run, got: {sql!r}")
    # conservative: a semicolon inside a string literal is refused too
    if ";" in statement:
        raise ValueError(f"only one statement may run, got: {sql!r}")
    db = open_db(rows)
    db.execute("PRAGMA query_only = ON")
    try:
        return [list(row) for row in db.execute(statement).fetchall()]
    except sqlite3.Error as error:
        raise ValueError(f"query failed: {error}: {sql!r}") from error
    finally:
        db.close()

