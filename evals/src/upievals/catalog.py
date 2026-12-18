from typing import NamedTuple

from upievals.models import Category


class Psp(NamedTuple):
    ifsc: str
    code: str
    axis_name: str
    icici_name: str
    ref_prefix: str


class Payee(NamedTuple):
    name: str
    vpa: str
    # None means a generic note is picked; gateway payees carry the merchant here
    note: str | None


class Merchant(NamedTuple):
    canonical: str
    category: Category
    payees: list[Payee]
    low: int
    high: int
    monthly: int
    day: int | None


class Person(NamedTuple):
    name: str
    vpa: str
    shop_like: bool


# all IFSCs, account names and handles below are fake or format-only
mPsps: dict[str, Psp] = {
    "ybl": Psp("YESB0YBLUPI", "YESB", "Yes Bank", "YES BANK LIMITE", "YBL"),
    "okaxis": Psp("UTIB0000100", "UTIB", "Axis Bank", "Axis Bank Ltd.", "AXL"),
    "axisbank": Psp("UTIB0000553", "UTIB", "Axis Bank", "Axis Bank Ltd.", "AXB"),
    "icici": Psp("ICIC0DC0099", "ICIC", "ICICI BANK", "ICICI Bank Ltd", "ICI"),
    "okicici": Psp("ICIC0000103", "ICIC", "ICICI BANK", "ICICI Bank Ltd", "OKI"),
    "hdfcbank": Psp("HDFC0000499", "HDFC", "HDFC BANK", "HDFC BANK LTD", "HDF"),
    "okhdfcbank": Psp("HDFC0000240", "HDFC", "HDFC BANK", "HDFC BANK LTD", "OKH"),
    "paytm": Psp("PYTM0123456", "PYTM", "Paytm Payments", "PAYTM PAYMENTS", "PTM"),
    "sbi": Psp("SBIN0016209", "SBIN", "State Bank Of I", "STATE BANK OF I", "SBI"),
    "oksbi": Psp("SBIN0000300", "SBIN", "State Bank Of I", "STATE BANK OF I", "OKS"),
    "apl": Psp("YESB0APLUPI", "YESB", "Yes Bank", "YES BANK LIMITE", "APL"),
    "airtel": Psp("AIRP0000001", "AIRP", "Airtel Payments", "AIRTEL PAYMENTS", "AIR"),
}

mGateways = {"RAZORPAY", "BILLDESK", "PAYU", "CASHFREE"}

mGenericNotes = ["NA", "Payment", "UPI", "Paid via PhonePe", "Payment from Ph", "Sent using Paytm", "Pay"]

mRefundNotes = ["REFUND", "Refund for order", "CANCELLATION REFUND", "RFND", "Return refund"]

mMerchants: list[Merchant] = [
    Merchant("Swiggy", Category.FOOD_DELIVERY, [
        Payee("SWIGGY", "swiggy@ybl", None),
        Payee("BUNDL TECHNOLOGIES", "swiggy.stores@axisbank", None),
        Payee("SWIGGY LIMITED", "swiggyupi@icici", None),
    ], 150, 750, 13, None),
    Merchant("Zomato", Category.FOOD_DELIVERY, [
        Payee("ZOMATO", "zomato@hdfcbank", None),
        Payee("ETERNAL LIMITED", "zomato.eternal@ybl", None),
        Payee("ZOMATO LTD", "zomatoorder@icici", None),
    ], 180, 800, 10, None),
    Merchant("Swiggy Instamart", Category.GROCERIES, [
        Payee("SWIGGY INSTAMART", "swiggyinstamart@ybl", None),
        Payee("SWIGGY", "instamart@icici", "Instamart order"),
    ], 200, 1300, 5, None),
    Merchant("Blinkit", Category.GROCERIES, [
        Payee("BLINKIT", "blinkit@hdfcbank", None),
        Payee("BLINK COMMERCE", "blinkit.pay@icici", None),
    ], 150, 1100, 5, None),
    Merchant("Zepto", Category.GROCERIES, [
        Payee("ZEPTO", "zepto@ybl", None),
        Payee("KIRANAKART TECHNOLOGIES", "zeptonow@axisbank", None),
    ], 150, 1000, 4, None),
    Merchant("BigBasket", Category.GROCERIES, [
        Payee("BIGBASKET", "bigbasket@icici", None),
        Payee("SUPERMARKET GROCERY SUPPLIES", "bb.supermarket@ybl", None),
    ], 600, 2800, 2, None),
    Merchant("Amazon", Category.SHOPPING, [
        Payee("AMAZON INDIA", "amazon@apl", None),
        Payee("AMAZON PAY", "amazonpay@icici", None),
    ], 250, 3000, 4, None),
    Merchant("Flipkart", Category.SHOPPING, [
        Payee("FLIPKART", "flipkart@axisbank", None),
        Payee("FLIPKART INTERNET", "fkpay@ybl", None),
    ], 300, 3500, 2, None),
    Merchant("Myntra", Category.SHOPPING, [
        Payee("MYNTRA", "myntra@ybl", None),
        Payee("MYNTRA DESIGNS", "myntradesigns@icici", None),
    ], 500, 3500, 1, None),
    Merchant("Uber", Category.TRANSPORT, [
        Payee("UBER INDIA", "uber@axisbank", None),
        Payee("UBER", "uber.rides@icici", None),
    ], 90, 550, 5, None),
    Merchant("Ola", Category.TRANSPORT, [
        Payee("OLA", "olacabs@ybl", None),
        Payee("ANI TECHNOLOGIES", "ani.ola@icici", None),
    ], 90, 500, 3, None),
    Merchant("Rapido", Category.TRANSPORT, [
        Payee("RAPIDO", "rapido@ybl", None),
        Payee("ROPPEN TRANSPORTATION", "rapido.bike@axisbank", None),
    ], 40, 220, 6, None),
    Merchant("Indian Oil", Category.FUEL, [
        Payee("IOCL MG ROAD COCO", "iocl.mgroad@icici", None),
        Payee("SRI SAI FUEL STATION", "indianoil.80231@sbi", None),
    ], 500, 2000, 2, None),
    Merchant("HP Petrol", Category.FUEL, [
        Payee("HP PETROL PUMP", "hpcl.kora@axisbank", None),
        Payee("BALAJI SERVICE STATION", "hppay.4471@icici", None),
    ], 500, 2000, 1, None),
    Merchant("Airtel", Category.BILLS_UTILITIES, [
        Payee("AIRTEL", "airtel@ybl", None),
        Payee("AIRTEL PAYMENTS BANK", "airtelpostpaid@airtel", None),
    ], 599, 599, 1, 8),
    Merchant("Jio", Category.BILLS_UTILITIES, [
        Payee("RELIANCE JIO", "jio@ybl", None),
        Payee("JIO PREPAID", "jiorecharge@paytm", None),
    ], 349, 349, 1, 20),
    Merchant("BESCOM", Category.BILLS_UTILITIES, [
        Payee("BILLDESK", "billdesk@hdfcbank", "BESCOM ELEC BILL"),
        Payee("BESCOM", "bescom@sbi", None),
    ], 900, 1900, 1, 12),
    Merchant("Netflix", Category.ENTERTAINMENT, [
        Payee("NETFLIX", "netflix@axisbank", None),
    ], 649, 649, 1, 15),
    Merchant("BookMyShow", Category.ENTERTAINMENT, [
        Payee("BOOKMYSHOW", "bookmyshow@icici", None),
        Payee("BIG TREE ENTERTAINMENT", "bigtree@axisbank", None),
        Payee("RAZORPAY", "razorpay@icici", "BOOKMYSHOW TICKETS"),
    ], 250, 1400, 2, None),
    Merchant("Apollo Pharmacy", Category.HEALTH, [
        Payee("APOLLO PHARMACY", "apollopharmacy@icici", None),
        Payee("APOLLO HEALTHCO", "apollo247@ybl", None),
    ], 150, 1600, 2, None),
    Merchant("IRCTC", Category.TRAVEL, [
        Payee("IRCTC", "irctc@sbi", None),
        Payee("IRCTC UTS", "irctcuts@ybl", None),
    ], 300, 2600, 1, None),
    Merchant("MakeMyTrip", Category.TRAVEL, [
        Payee("MAKEMYTRIP", "mmt@icici", None),
        Payee("MAKEMYTRIP INDIA PVT LTD", "makemytrip@axisbank", None),
    ], 3000, 9500, 1, None),
    Merchant("Udemy", Category.EDUCATION, [
        Payee("PAYU", "payu@axisbank", "UDEMY COURSE"),
        Payee("UDEMY", "udemy@icici", None),
    ], 399, 899, 1, None),
    Merchant("Zerodha", Category.INVESTMENTS, [
        Payee("RAZORPAY", "razorpay@icici", "ZERODHA COIN SIP"),
        Payee("ZERODHA BROKING", "zerodha@hdfcbank", None),
    ], 5000, 5000, 1, 5),
    Merchant("Groww", Category.INVESTMENTS, [
        Payee("GROWW", "groww@axisbank", None),
        Payee("NEXTBILLION TECHNOLOGY", "groww.sip@icici", None),
    ], 3000, 3000, 1, 10),
    Merchant("Urban Company", Category.OTHER, [
        Payee("URBAN COMPANY", "urbanclap@icici", None),
        Payee("CASHFREE", "cashfree@ybl", "URBAN COMPANY"),
    ], 300, 1500, 1, None),
]

mRefundable = ["Swiggy", "Zomato", "Amazon", "Flipkart", "Myntra", "IRCTC", "MakeMyTrip"]

mPeople: list[Person] = [
    Person("RAHUL K", "rahul@okaxis", False),
    Person("PRIYA S", "priya@ybl", False),
    Person("AMIT D", "amitd@okicici", False),
    Person("NEHA R", "neha.r@paytm", False),
    Person("VIKRAM PRASAD", "vikramp@oksbi", False),
    Person("ANJALI MEHTA", "anjali.m@ybl", False),
    # a restaurant-chain lookalike and a surname that contains UBER
    Person("SAGAR RATNA", "sagar.r@okaxis", True),
    Person("KARAN UBEROI", "karan.uberoi@ybl", True),
]

mLandlord = Person("SURESH BABU", "sureshbabu@okhdfcbank", False)

mEmployer = Payee("GLOBEX SOFTWARE PVT LTD", "globexpayroll@icici", None)
