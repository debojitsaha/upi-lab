import re

from upiparse.models import Bank

mRrn = r"(?P<rrn>\d{12})"
mDir = r"(?P<dir>DR|CR)"
mVpa = r"(?P<vpa>[^/]+@[^/]*)"
mTail = r"(?:/(?P<note>.*))?"
# a segment that is not a P2x payment type or DR/CR, so Axis, PNB and IndusInd lines don't read as names or notes
mNotTag = r"(?!(?:P2[AMPV]|DR|CR)/)"

mLayouts: dict[Bank, list[re.Pattern[str]]] = {
    Bank.HDFC: [
        # names and notes may hold hyphens, so anchor on the "@" token, the IFSC and the RRN
        re.compile(
            r"UPI-(?P<name>.*)-(?P<vpa>[^-/]+@[^-/]*)-(?P<bank_code>[A-Z]{4}0[A-Z0-9]{6})-"
            + mRrn
            + r"(?:-(?P<note>.*))?"
        ),
    ],
    Bank.SBI: [
        re.compile(
            r"(?:TO TRANSFER-|BY TRANSFER-|WDL TFR |DEP TFR )?UPI/"
            + mDir + "/" + mRrn + r"/(?P<name>[^/]*)/(?P<bank_code>[A-Z]{4})/" + mVpa + mTail
        ),
    ],
    Bank.YES: [
        # one sample had a letter before the RRN and a lowercase bank code
        re.compile(
            r"UPI/" + mDir + r"/[A-Za-z]?" + mRrn + r"/(?P<name>[^/]*)/(?P<bank_code>[A-Za-z]{4})/" + mVpa + mTail
        ),
    ],
    Bank.IDFC: [
        re.compile(r"UPI/" + mDir + "/" + mRrn + r"/(?P<name>[^/]*)/" + mVpa + r"/(?P<bank_code>[A-Z]{4})" + mTail),
    ],
    Bank.AU: [
        # AUBL is AU's own code; the segment after it is the account number, not a VPA
        re.compile(r"UPI/" + mDir + "/" + mRrn + r"/(?P<name>[^/]*)/(?P<bank_code>AUBL)/[^/@]*" + mTail),
        re.compile(r"UPI/" + mDir + "/" + mRrn + r"/(?P<name>[^/]*)/" + mVpa + r"/(?P<bank_code>AUBL)" + mTail),
    ],
    Bank.ICICI: [
        re.compile(r"UPI/" + mRrn + "/" + mNotTag + r"(?P<note>[^/]*)/" + mVpa + r"(?:/.*)?"),
        re.compile(r"UPI/(?P<name>[^/]*)/" + mVpa + r"/(?P<note>[^/]*)/[^/]*/" + mRrn + r"(?:/.*)?"),
    ],
    Bank.AXIS: [
        re.compile(r"UPI/P2[AMP]/" + mRrn + r"/(?P<name>[^/]*)(?:/[^/]*" + mTail + ")?"),
    ],
    Bank.KOTAK: [
        re.compile(r"UPI/" + mNotTag + r"(?P<name>[^/]*)/" + mRrn + mTail),
    ],
    Bank.BOB: [
        # the HH:MM:SS segment is the transaction time
        re.compile(r"UPI/" + mRrn + r"/\d{2}:\d{2}:\d{2}/UPI/" + mVpa + mTail),
        re.compile(r"UPI/" + mRrn + "/" + mNotTag + r"(?P<name>[^/]*)/[^/@]*"),
    ],
    Bank.PNB: [
        # the payee is a VPA (P2V) or a masked account number (P2A)
        re.compile(r"UPI/" + mRrn + r"/P2[AMV]/(?:" + mVpa + r"|[^/@]*)(?:/(?P<name>[^/]*))?"),
    ],
    Bank.FEDERAL: [
        # "UPI OUT" is the debit form guessed by symmetry with "UPI IN" (spec level C)
        re.compile(r"UPI (?P<dir>IN|OUT)/" + mRrn + "/" + mVpa + mTail),
        re.compile(r"UPI (?P<dir>CREDIT) " + mRrn),
    ],
    Bank.INDUSIND: [
        # segments after the bank code are not documented
        re.compile(r"UPI/" + mRrn + "/" + mDir + r"/(?P<name>[^/]*)/(?P<bank_code>[A-Z]{4})(?:/.*)?"),
    ],
}
