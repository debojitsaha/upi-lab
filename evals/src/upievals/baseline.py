from upiparse import parse

from upievals.models import Category

# first match wins, so the narrower keywords come before the brand they share a word with
mRules: list[tuple[Category, list[str]]] = [
    (Category.REFUND, ["refund", "rfnd"]),
    (Category.SALARY, ["salary"]),
    (Category.RENT, ["rent"]),
    (Category.GROCERIES, ["instamart", "blinkit", "zepto", "bigbasket"]),
    (Category.FOOD_DELIVERY, ["swiggy", "zomato"]),
    (Category.SHOPPING, ["amazon", "flipkart", "myntra"]),
    (Category.TRANSPORT, ["uber", "ola", "rapido"]),
    (Category.FUEL, ["fuel", "petrol", "iocl", "indianoil", "hpcl"]),
    (Category.BILLS_UTILITIES, ["airtel", "jio", "bescom", "electricity"]),
    (Category.ENTERTAINMENT, ["netflix", "bookmyshow"]),
    (Category.HEALTH, ["apollo", "pharmacy"]),
    (Category.TRAVEL, ["irctc", "makemytrip"]),
    (Category.EDUCATION, ["udemy"]),
    (Category.INVESTMENTS, ["zerodha", "groww"]),
    (Category.OTHER, ["urban company", "urbanclap"]),
]


def tag(narration: str) -> str | None:
    txn = parse(narration)
    text = " ".join(part for part in (txn.name, txn.vpa, txn.note) if part).lower()
    for category, words in mRules:
        if any(word in text for word in words):
            return category
    return None
