import pydantic
import pytest

from upiparse import Bank, Direction, parse


@pytest.mark.parametrize(
    ("narration", "name", "vpa", "note"),
    [
        pytest.param("UPI-RAHUL-K-rahul@okaxis-UTIB0000100-412345678901-NA", "RAHUL-K", "rahul@okaxis", None,
                     id="hyphen_in_name"),
        pytest.param("UPI-SWIGGY-swiggy@ybl-YESB0YBLUPI-412345678901-ORDER-16", "SWIGGY", "swiggy@ybl", "ORDER-16",
                     id="hyphen_in_note"),
        pytest.param("UPI-PRIYA  S-priya@ybl-YESB0YBLUPI-412345678901-", "PRIYA S", "priya@ybl", None,
                     id="double_space_empty_note"),
    ],
)
def test_hdfc_hyphens(narration: str, name: str, vpa: str, note: str | None) -> None:
    txn = parse(narration)
    assert (txn.bank, txn.rrn, txn.name, txn.vpa, txn.note) == (Bank.HDFC, "412345678901", name, vpa, note)


@pytest.mark.parametrize(
    ("narration", "bank_code", "rrn"),
    [
        pytest.param("UPI-SWIGGY-SWIGGYSTORES@ICICI-ICIC0DC009\n9-412345678901-GROCERIES", "ICIC0DC0099", "412345678901",
                     id="hdfc_mid_ifsc"),
        pytest.param("TO TRANSFER-UPI/DR/4123456\r\n78901/RAHUL K/UTIB/rahul@okaxis/Payment--", "UTIB", "412345678901",
                     id="sbi_mid_rrn_crlf"),
    ],
)
def test_wrapped_narration(narration: str, bank_code: str, rrn: str) -> None:
    txn = parse(narration)
    assert (txn.bank_code, txn.rrn, txn.raw) == (bank_code, rrn, narration)


def test_sbi_empty_name() -> None:
    txn = parse("TO TRANSFER-UPI/DR/412345678901//UTIB/rahul@okaxis/Payment--")
    assert (txn.bank, txn.name, txn.vpa, txn.note) == (Bank.SBI, None, "rahul@okaxis", "Payment")


def test_au_account_number_not_rrn() -> None:
    txn = parse("UPI/DR/412345678901/RAHUL K/AUBL/1234567890123456/Payment")
    assert (txn.bank, txn.rrn, txn.vpa) == (Bank.AU, "412345678901", None)


@pytest.mark.parametrize(
    "narration",
    [
        pytest.param("UPI-RAHUL K-rahul@okaxis-UTIB0000100-412345678901-NA", id="hdfc"),
        pytest.param("BY TRANSFER-UPI/CR/512345678902/PRIYA S/YESB/priya@ybl/NA--", id="sbi"),
        pytest.param("UPI/P2M/412345678901/SWIGGY/Yes Bank/NA", id="axis"),
        pytest.param("UPI/412345678901/14:32:07/UPI/rahul@okaxis/NA", id="bob"),
    ],
)
def test_na_note_is_none(narration: str) -> None:
    assert parse(narration).note is None


@pytest.mark.parametrize(
    ("narration", "hint", "expected"),
    [
        pytest.param("UPI/P2M/412345678901/SWIGGY/Yes Bank/NA", None, Direction.UNKNOWN, id="no_marker_no_hint"),
        pytest.param("UPI/P2M/412345678901/SWIGGY/Yes Bank/NA", Direction.DEBIT, Direction.DEBIT, id="hint_used"),
        pytest.param("UPI/PRIYA S/412345678901/rent", Direction.CREDIT, Direction.CREDIT, id="hint_used_kotak"),
        pytest.param("TO TRANSFER-UPI/DR/412345678901/RAHUL K/UTIB/rahul@okaxis/Payment--", Direction.CREDIT,
                     Direction.DEBIT, id="sbi_marker_overrides_hint"),
        pytest.param("UPI IN/412345678901/rahul@okaxis/MB UPI", Direction.DEBIT, Direction.CREDIT,
                     id="federal_marker_overrides_hint"),
        pytest.param("UPI/512345678902/CR/PRIY/HDFC", Direction.CREDIT, Direction.CREDIT, id="marker_agrees_with_hint"),
    ],
)
def test_direction_hint(narration: str, hint: Direction | None, expected: Direction) -> None:
    assert parse(narration, direction=hint).direction == expected


@pytest.mark.parametrize(
    ("narration", "name", "vpa", "bank_code"),
    [
        pytest.param("UPI/DR/412345678901/RAHUL K/YESB/rahul@okaxis/NA", "RAHUL K", "rahul@okaxis", "YESB",
                     id="sbi_or_yes"),
        pytest.param("UPI/DR/512345678902/PRIYA S/rahul@okicici/AUBL/Payment", "PRIYA S", "rahul@okicici", "AUBL",
                     id="idfc_or_au"),
    ],
)
def test_ambiguous_shape_has_no_bank(narration: str, name: str, vpa: str, bank_code: str) -> None:
    txn = parse(narration)
    assert (txn.bank, txn.direction, txn.name, txn.vpa, txn.bank_code) == (None, Direction.DEBIT, name, vpa, bank_code)


@pytest.mark.parametrize(
    ("narration", "bank", "message"),
    [
        pytest.param("NEFT-HDFC0000001-RAHUL K-412345678901", None, "not a UPI narration", id="neft"),
        pytest.param("ATM CASH WDL 412345678901", None, "not a UPI narration", id="atm"),
        pytest.param("", None, "not a UPI narration", id="empty"),
        pytest.param("UPI-RAHUL K-rahul@okaxis-UTIB0000100-41234567-NA", None, "no 12-digit RRN", id="short_rrn"),
        pytest.param("UPI/P2M/41234567890/SWIGGY/Yes Bank/NA", None, "no 12-digit RRN", id="eleven_digits"),
        pytest.param("UPI/RAHUL K/4123456789012/rent", None, "no 12-digit RRN", id="thirteen_digits"),
        pytest.param("TRANSFER TO XXXXXXXX1234 UPI/DR/412345678901/billdesk", None, "no known layout", id="pnb_old"),
        pytest.param("UPI/RAHUL K/rent/412345678901", None, "no known layout", id="unknown_shape"),
        pytest.param("UPI-SWIGGY-SWIGGYSTORES@ICICI-ICIC0DC0099-412345678901-GROCERIES", Bank.SBI, "no sbi layout",
                     id="wrong_bank_hint"),
        pytest.param("UPI/412345678901/512345678902/rent", None, "layouts disagree", id="conflicting_layouts"),
    ],
)
def test_invalid_input_raises(narration: str, bank: Bank | None, message: str) -> None:
    with pytest.raises(ValueError, match=message) as error:
        parse(narration, bank=bank)
    assert repr(narration) in str(error.value)


def test_txn_is_frozen() -> None:
    txn = parse("UPI/SWIGGY/512345678902/UPI")
    with pytest.raises(pydantic.ValidationError):
        txn.rrn = "512345678903"
