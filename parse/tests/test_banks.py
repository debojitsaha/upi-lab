import pytest

from upiparse import Bank, Direction, UpiTxn, parse

type Expected = tuple[Bank | None, Direction, str, str | None, str | None, str | None, str | None, str | None]


def fields(txn: UpiTxn) -> Expected:
    return (txn.bank, txn.direction, txn.rrn, txn.name, txn.vpa, txn.psp, txn.bank_code, txn.note)


# (narration, bank hint, (bank, direction, rrn, name, vpa, psp, bank_code, note))
mFixtures = [
    pytest.param(
        "UPI-SWIGGY-SWIGGYSTORES@ICICI-ICIC0DC0099-412345678901-GROCERIES", None,
        (Bank.HDFC, Direction.UNKNOWN, "412345678901", "SWIGGY", "swiggystores@icici", "icici", "ICIC0DC0099", "GROCERIES"),
        id="hdfc_merchant",
    ),
    pytest.param(
        "UPI-AMAZON INDIA-AMAZON@YAPL-YESB0APLUPI-512345678902-YOU ARE PAYING FOR", None,
        (Bank.HDFC, Direction.UNKNOWN, "512345678902", "AMAZON INDIA", "amazon@yapl", "yapl", "YESB0APLUPI",
         "YOU ARE PAYING FOR"),
        id="hdfc_truncated_note",
    ),
    pytest.param(
        "UPI-RAHUL K-rahul@okaxis-UTIB0000100-412345678901-NA", None,
        (Bank.HDFC, Direction.UNKNOWN, "412345678901", "RAHUL K", "rahul@okaxis", "okaxis", "UTIB0000100", None),
        id="hdfc_person_na_note",
    ),
    pytest.param(
        "TO TRANSFER-UPI/DR/412345678901/RAHUL K/UTIB/rahul@okaxis/Payment--", None,
        (Bank.SBI, Direction.DEBIT, "412345678901", "RAHUL K", "rahul@okaxis", "okaxis", "UTIB", "Payment"),
        id="sbi_debit",
    ),
    pytest.param(
        "BY TRANSFER-UPI/CR/512345678902/PRIYA S/YESB/priya@ybl/NA--", None,
        (Bank.SBI, Direction.CREDIT, "512345678902", "PRIYA S", "priya@ybl", "ybl", "YESB", None),
        id="sbi_credit",
    ),
    pytest.param(
        "WDL TFR UPI/DR/412345678901/SWIGGY/YESB/swiggy@ybl/Paym", None,
        (Bank.SBI, Direction.DEBIT, "412345678901", "SWIGGY", "swiggy@ybl", "ybl", "YESB", "Paym"),
        id="sbi_yono_debit",
    ),
    pytest.param(
        "DEP TFR UPI/CR/512345678902/PRIYA S/SBIN/priya@ybl/rent", None,
        (Bank.SBI, Direction.CREDIT, "512345678902", "PRIYA S", "priya@ybl", "ybl", "SBIN", "rent"),
        id="sbi_yono_credit",
    ),
    pytest.param(
        "UPI/412345678901/Payment from Ph/rahul@okaxis/Axis Bank Ltd./YBL0a1b2c3d4e5f6", None,
        (Bank.ICICI, Direction.UNKNOWN, "412345678901", None, "rahul@okaxis", "okaxis", None, "Payment from Ph"),
        id="icici_old",
    ),
    pytest.param(
        "UPI/SWIGGY/swiggy@ybl/Order/YES BANK LIMITE/412345678901/ICI0123abcd", None,
        (Bank.ICICI, Direction.UNKNOWN, "412345678901", "SWIGGY", "swiggy@ybl", "ybl", None, "Order"),
        id="icici_new",
    ),
    pytest.param(
        "UPI/P2M/412345678901/PhonePe/Yes Bank/Payment", None,
        (Bank.AXIS, Direction.UNKNOWN, "412345678901", "PhonePe", None, None, None, "Payment"),
        id="axis_p2m",
    ),
    pytest.param(
        "UPI/P2A/512345678902/RAHUL K/ICICI BANK/RENT", None,
        (Bank.AXIS, Direction.UNKNOWN, "512345678902", "RAHUL K", None, None, None, "RENT"),
        id="axis_p2a",
    ),
    pytest.param(
        "UPI/P2M/412345678901/SWIGGY/Yes Bank/NA", None,
        (Bank.AXIS, Direction.UNKNOWN, "412345678901", "SWIGGY", None, None, None, None),
        id="axis_na_note",
    ),
    pytest.param(
        "UPI/RAHUL KUMAR SH/412345678901/Payment from Ph", None,
        (Bank.KOTAK, Direction.UNKNOWN, "412345678901", "RAHUL KUMAR SH", None, None, None, "Payment from Ph"),
        id="kotak_person",
    ),
    pytest.param(
        "UPI/SWIGGY/512345678902/UPI", None,
        (Bank.KOTAK, Direction.UNKNOWN, "512345678902", "SWIGGY", None, None, None, "UPI"),
        id="kotak_merchant",
    ),
    pytest.param(
        "UPI/PRIYA S/412345678901/rent", None,
        (Bank.KOTAK, Direction.UNKNOWN, "412345678901", "PRIYA S", None, None, None, "rent"),
        id="kotak_note",
    ),
    pytest.param(
        "UPI/DR/412345678901/RAHUL K/YESB/rahul@okaxis/NA", Bank.YES,
        (Bank.YES, Direction.DEBIT, "412345678901", "RAHUL K", "rahul@okaxis", "okaxis", "YESB", None),
        id="yes_debit_person",
    ),
    pytest.param(
        "UPI/DR/512345678902/SWIGGY/YESB/swiggy@ybl/UPI", Bank.YES,
        (Bank.YES, Direction.DEBIT, "512345678902", "SWIGGY", "swiggy@ybl", "ybl", "YESB", "UPI"),
        id="yes_debit_merchant",
    ),
    pytest.param(
        "UPI/DR/D412345678901/RAHUL K/yesb/rahul@okaxis/NA", None,
        (Bank.YES, Direction.DEBIT, "412345678901", "RAHUL K", "rahul@okaxis", "okaxis", "yesb", None),
        id="yes_letter_prefixed_rrn",
    ),
    pytest.param(
        "UPI/DR/412345678901/RAHUL K/rahul@okaxis/UTIB/Payment", None,
        (Bank.IDFC, Direction.DEBIT, "412345678901", "RAHUL K", "rahul@okaxis", "okaxis", "UTIB", "Payment"),
        id="idfc_debit",
    ),
    pytest.param(
        "UPI/CR/512345678902/PRIYA S/priya@ybl/YESB/NA", None,
        (Bank.IDFC, Direction.CREDIT, "512345678902", "PRIYA S", "priya@ybl", "ybl", "YESB", None),
        id="idfc_credit",
    ),
    pytest.param(
        "UPI/412345678901/14:32:07/UPI/rahul@okaxis/NA", None,
        (Bank.BOB, Direction.UNKNOWN, "412345678901", None, "rahul@okaxis", "okaxis", None, None),
        id="bob_person",
    ),
    pytest.param(
        "UPI/512345678902/09:05:44/UPI/swiggy.stores@axisb/Payment", None,
        (Bank.BOB, Direction.UNKNOWN, "512345678902", None, "swiggy.stores@axisb", "axisb", None, "Payment"),
        id="bob_cut_vpa",
    ),
    pytest.param(
        "UPI/412345678901/P2A/XXXXXXXX1234", None,
        (Bank.PNB, Direction.UNKNOWN, "412345678901", None, None, None, None, None),
        id="pnb_p2a",
    ),
    pytest.param(
        "UPI IN/412345678901/rahul@okaxis/MB UPI", None,
        (Bank.FEDERAL, Direction.CREDIT, "412345678901", None, "rahul@okaxis", "okaxis", None, "MB UPI"),
        id="federal_credit",
    ),
    pytest.param(
        "UPI CREDIT 512345678902", None,
        (Bank.FEDERAL, Direction.CREDIT, "512345678902", None, None, None, None, None),
        id="federal_old_credit",
    ),
    pytest.param(
        "UPI/412345678901/DR/RAHU/PUNB", None,
        (Bank.INDUSIND, Direction.DEBIT, "412345678901", "RAHU", None, None, "PUNB", None),
        id="indusind_debit",
    ),
    pytest.param(
        "UPI/512345678902/CR/PRIY/HDFC", None,
        (Bank.INDUSIND, Direction.CREDIT, "512345678902", "PRIY", None, None, "HDFC", None),
        id="indusind_credit",
    ),
    pytest.param(
        "UPI/DR/412345678901/RAHUL K/AUBL/XXXXXXXXXXXX1234/Payment", None,
        (Bank.AU, Direction.DEBIT, "412345678901", "RAHUL K", None, None, "AUBL", "Payment"),
        id="au_debit",
    ),
    pytest.param(
        "UPI/CR/512345678902/PRIYA S/AUBL/XXXXXXXXXXXX5678/NA", None,
        (Bank.AU, Direction.CREDIT, "512345678902", "PRIYA S", None, None, "AUBL", None),
        id="au_credit",
    ),
]

# formats the spec marks as C (inferred): guessed layouts or guessed segment meanings
mInferredFixtures = [
    pytest.param(
        "UPI/NETFLIX/netflix@axisbank/MandateExe/AXIS BANK/412345678901/AXL0123abcd", None,
        (Bank.ICICI, Direction.UNKNOWN, "412345678901", "NETFLIX", "netflix@axisbank", "axisbank", None, "MandateExe"),
        id="icici_mandate_inferred",
    ),
    pytest.param(
        "UPI/412345678901/RAHUL K/gpay-1234", None,
        (Bank.BOB, Direction.UNKNOWN, "412345678901", "RAHUL K", None, None, None, None),
        id="bob_variant_inferred",
    ),
    pytest.param(
        "UPI/512345678902/P2V/rahul@okaxis/RAHUL K", None,
        (Bank.PNB, Direction.UNKNOWN, "512345678902", "RAHUL K", "rahul@okaxis", "okaxis", None, None),
        id="pnb_p2v_inferred",
    ),
    pytest.param(
        "UPI OUT/412345678901/swiggy@ybl/SWIGGY ORDER", None,
        (Bank.FEDERAL, Direction.DEBIT, "412345678901", None, "swiggy@ybl", "ybl", None, "SWIGGY ORDER"),
        id="federal_debit_inferred",
    ),
    pytest.param(
        "UPI/DR/512345678902/PRIYA S/rahul@okicici/AUBL/Payment", Bank.AU,
        (Bank.AU, Direction.DEBIT, "512345678902", "PRIYA S", "rahul@okicici", "okicici", "AUBL", "Payment"),
        id="au_vpa_variant_inferred",
    ),
]


@pytest.mark.parametrize(("narration", "bank", "expected"), mFixtures)
def test_bank_fixture(narration: str, bank: Bank | None, expected: Expected) -> None:
    txn = parse(narration, bank=bank)
    assert fields(txn) == expected
    assert txn.raw == narration


@pytest.mark.parametrize(("narration", "bank", "expected"), mInferredFixtures)
def test_bank_fixture_inferred(narration: str, bank: Bank | None, expected: Expected) -> None:
    assert fields(parse(narration, bank=bank)) == expected


@pytest.mark.parametrize(("narration", "bank", "expected"), mFixtures + mInferredFixtures)
def test_bank_hint_agrees(narration: str, bank: Bank | None, expected: Expected) -> None:
    assert parse(narration, bank=expected[0]) == parse(narration, bank=bank).model_copy(update={"bank": expected[0]})
