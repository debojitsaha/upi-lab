from enum import StrEnum

from pydantic import BaseModel, ConfigDict


class Bank(StrEnum):
    HDFC = "hdfc"
    SBI = "sbi"
    ICICI = "icici"
    AXIS = "axis"
    KOTAK = "kotak"
    YES = "yes"
    IDFC = "idfc"
    BOB = "bob"
    PNB = "pnb"
    FEDERAL = "federal"
    INDUSIND = "indusind"
    AU = "au"


class Direction(StrEnum):
    DEBIT = "debit"
    CREDIT = "credit"
    UNKNOWN = "unknown"


class UpiTxn(BaseModel):
    model_config = ConfigDict(frozen=True)

    bank: Bank | None
    direction: Direction
    rrn: str
    name: str | None
    vpa: str | None
    psp: str | None
    bank_code: str | None
    note: str | None
    raw: str
