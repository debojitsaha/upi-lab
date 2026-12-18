from enum import StrEnum

from pydantic import BaseModel, ConfigDict
from upiparse import Bank, Direction


class Category(StrEnum):
    FOOD_DELIVERY = "food_delivery"
    GROCERIES = "groceries"
    SHOPPING = "shopping"
    TRANSPORT = "transport"
    FUEL = "fuel"
    BILLS_UTILITIES = "bills_utilities"
    RENT = "rent"
    ENTERTAINMENT = "entertainment"
    HEALTH = "health"
    TRAVEL = "travel"
    EDUCATION = "education"
    INVESTMENTS = "investments"
    P2P_TRANSFER = "p2p_transfer"
    SALARY = "salary"
    REFUND = "refund"
    OTHER = "other"


class Trap(StrEnum):
    ALT_HANDLE = "alt_handle"
    SWIGGY_INSTAMART = "swiggy_instamart"
    TRUNCATED_NAME = "truncated_name"
    SHOP_LIKE_PERSON = "shop_like_person"
    GATEWAY = "gateway"
    REFUND = "refund"
    RENT_TO_PERSON = "rent_to_person"


class LedgerRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    date: str
    amount: int
    direction: Direction
    bank: Bank
    narration: str
    merchant: str | None
    person: str | None
    category: Category
    traps: list[Trap]


class Question(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    question: str
    answer: int | float | str
    kind: str
    sql: str


class GroupStats(BaseModel):
    rows: int
    answered: int
    correct: int
    coverage: float
    accuracy: float | None


class CategoryStats(BaseModel):
    category: Category
    support: int
    predicted: int
    precision: float | None
    recall: float | None


class TagReport(BaseModel):
    tagger: str
    overall: GroupStats
    trap: GroupStats
    clean: GroupStats
    categories: list[CategoryStats]


class QaReport(BaseModel):
    agent: str
    total: int
    answered: int
    correct: int
    coverage: float
    accuracy: float
