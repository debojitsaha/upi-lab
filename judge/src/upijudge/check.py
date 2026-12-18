import re

from upijudge.models import Cell

mNumberPattern = re.compile(r"\d+(?:,\d+)*(?:\.\d+)?")
mTolerance = 1


def numbers(text: str) -> list[float]:
    return [float(match.replace(",", "")) for match in mNumberPattern.findall(text)]


def ungrounded(answer: str, question: str, rows: list[list[Cell]]) -> list[float]:
    asked = numbers(question)
    # signs are dropped on both sides, so "₹3,000 less" is grounded by a -3000 difference
    cells = [abs(cell) for row in rows for cell in row if isinstance(cell, int | float)]
    return [
        number for number in numbers(answer)
        if number not in asked and not any(abs(number - cell) <= mTolerance for cell in cells)
    ]

