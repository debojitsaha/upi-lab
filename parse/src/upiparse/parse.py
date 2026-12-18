import re

from upiparse.layouts import mLayouts
from upiparse.models import Bank, Direction, UpiTxn

mRrnPattern = re.compile(r"(?<!\d)\d{12}(?!\d)")
mEmpty = {"", "NA", "N/A"}
mMarkers = {
    "DR": Direction.DEBIT,
    "OUT": Direction.DEBIT,
    "CR": Direction.CREDIT,
    "IN": Direction.CREDIT,
    "CREDIT": Direction.CREDIT,
}


def parse(narration: str, *, bank: Bank | None = None, direction: Direction | None = None) -> UpiTxn:
    # PDF wrapping breaks lines mid-token, so join them with no space; SBI pads lines with a trailing "--"
    text = narration.replace("\r", "").replace("\n", "").strip().rstrip("-")
    if "UPI" not in text:
        raise ValueError(f"not a UPI narration: {narration!r}")
    if mRrnPattern.search(text) is None:
        raise ValueError(f"no 12-digit RRN in UPI narration: {narration!r}")
    matches: list[tuple[Bank, UpiTxn]] = []
    for layout_bank in [bank] if bank else list(Bank):
        for pattern in mLayouts[layout_bank]:
            match = pattern.fullmatch(text)
            if match is None:
                continue
            groups = match.groupdict()
            name = " ".join((groups.get("name") or "").split())
            note = (groups.get("note") or "").strip()
            vpa = (groups.get("vpa") or "").strip().lower()
            marker = groups.get("dir")
            txn = UpiTxn(
                bank=None,
                direction=mMarkers[marker] if marker else (direction or Direction.UNKNOWN),
                rrn=match["rrn"],
                name=None if name in mEmpty else name,
                vpa=vpa or None,
                psp=vpa.partition("@")[2] or None,
                bank_code=groups.get("bank_code"),
                note=None if note in mEmpty else note,
                raw=narration,
            )
            matches.append((layout_bank, txn))
    if not matches:
        raise ValueError(f"no {bank or 'known'} layout matches UPI narration: {narration!r}")
    first = matches[0][1]
    if any(txn != first for _, txn in matches):
        raise ValueError(f"layouts disagree on the fields of UPI narration: {narration!r}")
    banks = {layout_bank for layout_bank, _ in matches}
    return first.model_copy(update={"bank": banks.pop() if len(banks) == 1 else None})
