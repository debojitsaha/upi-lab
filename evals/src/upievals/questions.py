import sqlite3

from upievals.models import LedgerRow, Question

mMonthNames = {"2026-09": "September 2026", "2026-10": "October 2026", "2026-11": "November 2026"}
mSpendCategories = {
    "food_delivery": "food delivery",
    "groceries": "groceries",
    "transport": "cabs and bike taxis",
    "shopping": "shopping",
}
mDebit = "direction = 'debit'"
mCredit = "direction = 'credit'"


def month(value: str) -> str:
    return f"substr(date, 1, 7) = '{value}'"


def open_db(rows: list[LedgerRow]) -> sqlite3.Connection:
    db = sqlite3.connect(":memory:")
    db.execute(
        "CREATE TABLE ledger (id TEXT PRIMARY KEY, date TEXT, amount INTEGER, direction TEXT, bank TEXT, "
        "narration TEXT, merchant TEXT, person TEXT, category TEXT)"
    )
    db.executemany(
        "INSERT INTO ledger VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [(r.id, r.date, r.amount, r.direction, r.bank, r.narration, r.merchant, r.person, r.category) for r in rows],
    )
    return db


mSpecs: list[tuple[str, str, str]] = [
    *[
        (f"How much did I spend on {label} in {name}?", "sum",
         f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = '{category}' AND {month(value)}")
        for value, name in mMonthNames.items()
        for category, label in mSpendCategories.items()
    ],
    *[
        (f"What was my total spending in {name}?", "sum",
         f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND {month(value)}")
        for value, name in mMonthNames.items()
    ],
    *[
        (f"Which merchant did I pay the most in {name}?", "argmax",
         (f"SELECT merchant FROM ledger WHERE {mDebit} AND merchant IS NOT NULL AND {month(value)} "
          "GROUP BY merchant ORDER BY SUM(amount) DESC, merchant LIMIT 1"))
        for value, name in mMonthNames.items()
    ],
    ("How much did I invest through SIPs from September to November 2026?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'investments'"),
    ("How much did I spend on fuel from September to November 2026?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'fuel'"),
    ("How much rent did I pay from September to November 2026?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'rent'"),
    ("How much salary was credited to me from September to November 2026?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mCredit} AND category = 'salary'"),
    ("What did I pay for electricity in October 2026?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND merchant = 'BESCOM' AND {month('2026-10')}"),
    ("How much did I spend on bills and utilities in November 2026?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'bills_utilities' AND {month('2026-11')}"),
    ("How much did I spend on entertainment in September 2026?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'entertainment' AND {month('2026-09')}"),
    ("What were my net refunds in Q4 2026 so far?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mCredit} AND category = 'refund' AND date >= '2026-10-01'"),
    ("How much money did friends send me from September to November 2026?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mCredit} AND category = 'p2p_transfer'"),
    ("How much did I send to RAHUL K in total?", "sum",
     f"SELECT SUM(amount) FROM ledger WHERE {mDebit} AND person = 'RAHUL K'"),
    ("How many times did I take an Uber or Ola in September 2026?", "count",
     f"SELECT COUNT(*) FROM ledger WHERE {mDebit} AND merchant IN ('Uber', 'Ola') AND {month('2026-09')}"),
    ("How many Rapido rides did I take in October 2026?", "count",
     f"SELECT COUNT(*) FROM ledger WHERE {mDebit} AND merchant = 'Rapido' AND {month('2026-10')}"),
    ("How many Swiggy food orders did I place in November 2026?", "count",
     f"SELECT COUNT(*) FROM ledger WHERE {mDebit} AND merchant = 'Swiggy' AND {month('2026-11')}"),
    ("How many Swiggy Instamart orders did I place from September to November 2026?", "count",
     f"SELECT COUNT(*) FROM ledger WHERE {mDebit} AND merchant = 'Swiggy Instamart'"),
    ("How many payments over ₹2,000 did I make in November 2026?", "count",
     f"SELECT COUNT(*) FROM ledger WHERE {mDebit} AND amount > 2000 AND {month('2026-11')}"),
    ("How many different merchants did I pay in October 2026?", "count",
     f"SELECT COUNT(DISTINCT merchant) FROM ledger WHERE {mDebit} AND {month('2026-10')}"),
    ("How many refunds did I get from September to November 2026?", "count",
     f"SELECT COUNT(*) FROM ledger WHERE {mCredit} AND category = 'refund'"),
    ("How many times did I send money to PRIYA S?", "count",
     f"SELECT COUNT(*) FROM ledger WHERE {mDebit} AND person = 'PRIYA S'"),
    ("What was my largest single debit in October 2026?", "max",
     f"SELECT MAX(amount) FROM ledger WHERE {mDebit} AND {month('2026-10')}"),
    ("What was my largest single shopping purchase in October 2026?", "max",
     f"SELECT MAX(amount) FROM ledger WHERE {mDebit} AND category = 'shopping' AND {month('2026-10')}"),
    ("What was my largest grocery order in November 2026?", "max",
     f"SELECT MAX(amount) FROM ledger WHERE {mDebit} AND category = 'groceries' AND {month('2026-11')}"),
    ("What was the largest refund I received?", "max",
     f"SELECT MAX(amount) FROM ledger WHERE {mCredit} AND category = 'refund'"),
    ("What was my cheapest Rapido ride?", "min",
     f"SELECT MIN(amount) FROM ledger WHERE {mDebit} AND merchant = 'Rapido'"),
    ("Which category did I spend the most on in October 2026, not counting rent or money sent to people?", "argmax",
     (f"SELECT category FROM ledger WHERE {mDebit} AND category NOT IN ('rent', 'p2p_transfer') AND {month('2026-10')} "
      "GROUP BY category ORDER BY SUM(amount) DESC, category LIMIT 1")),
    ("Who did I send the most money to, not counting rent?", "argmax",
     (f"SELECT person FROM ledger WHERE {mDebit} AND category = 'p2p_transfer' "
      "GROUP BY person ORDER BY SUM(amount) DESC, person LIMIT 1")),
    ("Which did I order food from more often in September 2026, Swiggy or Zomato?", "argmax",
     (f"SELECT merchant FROM ledger WHERE {mDebit} AND merchant IN ('Swiggy', 'Zomato') AND {month('2026-09')} "
      "GROUP BY merchant ORDER BY COUNT(*) DESC, merchant LIMIT 1")),
    ("What was my average Swiggy food order in October 2026?", "avg",
     f"SELECT ROUND(AVG(amount), 2) FROM ledger WHERE {mDebit} AND merchant = 'Swiggy' AND {month('2026-10')}"),
    ("What was my average Uber fare from September to November 2026?", "avg",
     f"SELECT ROUND(AVG(amount), 2) FROM ledger WHERE {mDebit} AND merchant = 'Uber'"),
    ("By how much did my grocery spending change from September to November 2026 (November minus September)?",
     "diff",
     (f"SELECT (SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'groceries' AND {month('2026-11')}) - "
      f"(SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'groceries' AND {month('2026-09')})")),
    ("By how much did my food delivery spending change from September to October 2026 (October minus September)?",
     "diff",
     (f"SELECT (SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'food_delivery' AND {month('2026-10')}) - "
      f"(SELECT SUM(amount) FROM ledger WHERE {mDebit} AND category = 'food_delivery' AND {month('2026-09')})")),
    ("How much more or less did I spend in November 2026 than in October 2026 (November minus October)?", "diff",
     (f"SELECT (SELECT SUM(amount) FROM ledger WHERE {mDebit} AND {month('2026-11')}) - "
      f"(SELECT SUM(amount) FROM ledger WHERE {mDebit} AND {month('2026-10')})")),
    ("How much did I save in October 2026, as all credits minus all debits?", "diff",
     ("SELECT SUM(CASE WHEN direction = 'credit' THEN amount ELSE -amount END) FROM ledger "
      f"WHERE {month('2026-10')}")),
    ("What is my net with RAHUL K, as money received minus money sent?", "diff",
     ("SELECT SUM(CASE WHEN direction = 'credit' THEN amount ELSE -amount END) FROM ledger "
      "WHERE person = 'RAHUL K'")),
]


def build_questions(rows: list[LedgerRow]) -> list[Question]:
    db = open_db(rows)
    questions: list[Question] = []
    for number, (text, kind, sql) in enumerate(mSpecs, start=1):
        answer: int | float | str | None = db.execute(sql).fetchone()[0]
        if answer is None:
            raise ValueError(f"question {text!r} has no answer in the ledger: {sql}")
        questions.append(Question(id=f"q{number:02d}", question=text, answer=answer, kind=kind, sql=sql))
    return questions
