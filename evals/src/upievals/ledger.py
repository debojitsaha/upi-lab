from random import Random

from upiparse import Bank, Direction

from upievals.catalog import (
    Payee,
    Person,
    mEmployer,
    mGateways,
    mGenericNotes,
    mLandlord,
    mMerchants,
    mPeople,
    mRefundable,
    mRefundNotes,
)
from upievals.models import Category, LedgerRow, Trap
from upievals.narrate import narrate

mSeed = 20260901
mMonths = {"2026-09": ("SEP", 30), "2026-10": ("OCT", 31), "2026-11": ("NOV", 30)}
mBanks = [Bank.HDFC, Bank.SBI, Bank.AXIS, Bank.KOTAK, Bank.ICICI]
mBankWeights = [30, 20, 20, 15, 15]
mRentBanks = [Bank.HDFC, Bank.AXIS, Bank.KOTAK]
mRentNotes = ["RENT SEP 2026", "NA", "flat 4B"]
mRent = 22000
mSalary = 110000
mAltShare = 0.2
mPeopleWeights = [6, 5, 4, 3, 3, 3, 2, 2]
mP2pNotes = ["NA", "dinner", "cab share", "movie", "Payment from Ph", "trip", "UPI", "gift"]
mP2pDebits = 12
mP2pCredits = 4


class Builder:
    def __init__(self, seed: int) -> None:
        self.rng = Random(seed)
        self.rrns: set[str] = set()
        self.rows: list[LedgerRow] = []

    def add(
        self,
        date: str,
        amount: int,
        direction: Direction,
        bank: Bank,
        payee: Payee,
        merchant: str | None,
        person: str | None,
        category: Category,
        traps: list[Trap],
    ) -> None:
        rrn = str(self.rng.randrange(10**11, 10**12))
        while rrn in self.rrns:
            rrn = str(self.rng.randrange(10**11, 10**12))
        self.rrns.add(rrn)
        note = payee.note or self.rng.choice(mGenericNotes)
        narration, truncated = narrate(self.rng, bank, payee.name, payee.vpa, note, rrn, direction, person is not None)
        self.rows.append(LedgerRow(
            id="",
            date=date,
            amount=amount,
            direction=direction,
            bank=bank,
            narration=narration,
            merchant=merchant,
            person=person,
            category=category,
            traps=(traps + [Trap.TRUNCATED_NAME]) if truncated else traps,
        ))

    def bank(self) -> Bank:
        return self.rng.choices(mBanks, mBankWeights)[0]

    def p2p(self, month: str, days: int, direction: Direction) -> None:
        person: Person = self.rng.choices(mPeople, mPeopleWeights)[0]
        payee = Payee(person.name, person.vpa, self.rng.choice(mP2pNotes))
        traps = [Trap.SHOP_LIKE_PERSON] if person.shop_like else []
        self.add(f"{month}-{self.rng.randint(1, days):02d}", self.rng.randint(10, 200) * 10, direction, self.bank(),
                 payee, None, person.name, Category.P2P_TRANSFER, traps)


def build_ledger(seed: int) -> list[LedgerRow]:
    builder = Builder(seed)
    rng = builder.rng
    for index, (month, (label, days)) in enumerate(mMonths.items()):
        salary = Payee(mEmployer.name, mEmployer.vpa, f"SALARY {label} 2026")
        builder.add(f"{month}-01", mSalary, Direction.CREDIT, Bank.HDFC, salary, "Globex Software", None,
                    Category.SALARY, [])
        rent = Payee(mLandlord.name, mLandlord.vpa, mRentNotes[index])
        builder.add(f"{month}-03", mRent, Direction.DEBIT, mRentBanks[index], rent, None, mLandlord.name,
                    Category.RENT, [Trap.RENT_TO_PERSON])
        for merchant in mMerchants:
            primary, *alternates = merchant.payees
            for _ in range(merchant.monthly):
                day = merchant.day or rng.randint(1, days)
                payee = rng.choice(alternates) if alternates and rng.random() < mAltShare else primary
                traps: list[Trap] = []
                if payee != primary:
                    traps.append(Trap.ALT_HANDLE)
                if payee.name in mGateways:
                    traps.append(Trap.GATEWAY)
                if merchant.canonical == "Swiggy Instamart":
                    traps.append(Trap.SWIGGY_INSTAMART)
                builder.add(f"{month}-{day:02d}", rng.randint(merchant.low, merchant.high), Direction.DEBIT,
                            builder.bank(), payee, merchant.canonical, None, merchant.category, traps)
        for _ in range(mP2pDebits):
            builder.p2p(month, days, Direction.DEBIT)
        for _ in range(mP2pCredits):
            builder.p2p(month, days, Direction.CREDIT)
        for _ in range(2 + rng.randint(0, 1)):
            name = rng.choice(mRefundable)
            refunded = next(m for m in mMerchants if m.canonical == name).payees[0]
            payee = Payee(refunded.name, refunded.vpa, rng.choice(mRefundNotes))
            builder.add(f"{month}-{rng.randint(1, days):02d}", rng.randint(150, 2500), Direction.CREDIT,
                        builder.bank(), payee, name, None, Category.REFUND, [Trap.REFUND])
    rows = sorted(builder.rows, key=lambda row: row.date)
    return [row.model_copy(update={"id": f"t{number:03d}"}) for number, row in enumerate(rows, start=1)]
