from random import Random

from upiparse import Bank, Direction

from upievals.catalog import mPsps

mHdfcWidth = 70
mAxisNameWidth = 10
mKotakNameWidth = 14
mNoteWidth = 15
mHex = "0123456789abcdef"


def cut(text: str, width: int) -> str:
    return text[:width].rstrip()


def narrate(
    rng: Random, bank: Bank, name: str, vpa: str, note: str, rrn: str, direction: Direction, person: bool
) -> tuple[str, bool]:
    psp = mPsps[vpa.partition("@")[2]]
    match bank:
        case Bank.HDFC:
            head = f"UPI-{name}-{vpa}-{psp.ifsc}-{rrn}-"
            # AA/CSV exports cut the whole line at a fixed width, which only ever eats into the note here
            return head + (cut(note, mHdfcWidth - len(head)) or "NA"), False
        case Bank.SBI:
            marker = "DR" if direction == Direction.DEBIT else "CR"
            body = f"UPI/{marker}/{rrn}/{name}/{psp.code}/{vpa}/{note}"
            if rng.random() < 0.5:
                return ("TO TRANSFER-" if marker == "DR" else "BY TRANSFER-") + body + "--", False
            return ("WDL TFR " if marker == "DR" else "DEP TFR ") + body, False
        case Bank.AXIS:
            short = cut(name, mAxisNameWidth)
            kind = "P2A" if person else "P2M"
            return f"UPI/{kind}/{rrn}/{short}/{psp.axis_name}/{note}", short != name
        case Bank.KOTAK:
            short = cut(name, mKotakNameWidth)
            return f"UPI/{short}/{rrn}/{cut(note, mNoteWidth) or 'NA'}", short != name
        case Bank.ICICI:
            ref = psp.ref_prefix + "".join(rng.choice(mHex) for _ in range(13))
            return f"UPI/{rrn}/{cut(note, mNoteWidth) or 'NA'}/{vpa}/{psp.icici_name}/{ref}", False
    raise ValueError(f"no narration builder for bank {bank}")
