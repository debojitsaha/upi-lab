<p align="center"><img src=".github/logo.png" width="180" alt="upi-lab logo"></p>

# upi-lab

[![ci](https://github.com/debojitsaha/upi-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/debojitsaha/upi-lab/actions/workflows/ci.yml) [![license: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE) **Live demo: [upi-lab.netlify.app](https://upi-lab.netlify.app)**

A test-first lab for the three places where Indian personal-finance apps get money data wrong: **parsing** UPI narrations, **tagging** them with a merchant and category, and **answering** questions about them with an LLM.

<p align="center"><img src=".github/screenshot.jpg" width="560" alt="The upi-lab ledger: a spend line chart, a category donut and transactions grouped by day"></p>

Banks don't tell an app who you paid. Over Account Aggregator feeds and statements they send a narration string, and its layout changes from bank to bank:

```text
UPI-SWIGGY-SWIGGYSTORES@ICICI-ICIC0DC0099-412345678901-GROCERIES        # HDFC
TO TRANSFER-UPI/DR/412345678901/RAHUL K/UTIB/rahul@okaxis/Payment--      # SBI
UPI/P2M/412345678901/PhonePe/Yes Bank/Payment                            # Axis
UPI/RAHUL KUMAR SH/412345678901/Payment from Ph                          # Kotak
```

Every total, budget and AI answer an app shows is built on its guess about these strings. upi-lab makes each layer of that guess measurable.

| Package | What it does | Language | Tests |
|---|---|---|---|
| [`parse/`](parse) | `upiparse`: narration → one typed record, for 12 banks | Python 3.12+ | 98 |
| [`evals/`](evals) | `upievals`: synthetic ledger with traps, 51 money questions, scorer, baseline tagger | Python 3.12+ | 357 |
| [`judge/`](judge) | `upijudge`: LangGraph answer agent with a judge that verifies every number, FastAPI `POST /ask` | Python 3.12+ | 16 |
| [`web/`](web) | Ledger with spend charts, a day-by-day activity list and export; an ask page; upload your own statement (parsed in the browser); the judge runs in the browser with your key or a local Ollama | TypeScript, React 19 | 466 |

```text
upi-lab/
├── parse/    upiparse   ← no dependencies but pydantic
├── evals/    upievals   ← depends on upiparse
├── judge/    upijudge   ← depends on upiparse + upievals, reads evals/data
└── web/      React app  ← reads evals/data at build time, calls judge over HTTP
```

---

## Quick start

Requirements: Python 3.12+, [uv](https://docs.astral.sh/uv/) (or pip), Node 22+.

The three Python packages are one uv workspace with a single `uv.lock` at the root.

```bash
git clone https://github.com/debojitsaha/upi-lab.git && cd upi-lab

# Python with uv: one environment and one lockfile for all three packages
uv sync --all-packages --all-extras
uv run --directory parse pytest -q
uv run --directory evals pytest -q
uv run --directory judge pytest -q

# or with pip, in one command
python -m venv .venv && source .venv/bin/activate
pip install -e ./parse -e ./evals -e './judge[openai]' pytest httpx

# score the baseline tagger
python -m upievals.run --tagger baseline

# web app
cd web && npm install && npm test && npm run dev    # http://localhost:5173
```

The judge needs an LLM only when you run it for real (the test suite uses a scripted stand-in model). See [Running the judge](#running-the-judge).

---

## `parse/`: upiparse

Turns one narration line into a frozen Pydantic model.

```python
from upiparse import parse, Bank, Direction

txn = parse("UPI-APOLLO PHARMACY-apollopharmacy@icici-ICIC0DC0099-605951702291-PAYMENT FROM PHONE")
txn.bank       # Bank.HDFC
txn.rrn        # '605951702291'
txn.name       # 'APOLLO PHARMACY'
txn.vpa        # 'apollopharmacy@icici'
txn.psp        # 'icici'        (the part of the VPA after @)
txn.bank_code  # 'ICIC0DC0099'
txn.note       # 'PAYMENT FROM PHONE'
txn.direction  # Direction.UNKNOWN (HDFC doesn't say; the statement's debit/credit column does)

parse("UPI/412345678901/Payment from Ph/rahul@okaxis/Axis Bank Ltd./YBL0a1b2c3d4e5f6", bank=Bank.ICICI)
parse("UPI CREDIT 512345678902", direction=Direction.CREDIT)
```

### API

```python
def parse(narration: str, *, bank: Bank | None = None, direction: Direction | None = None) -> UpiTxn
```

| Argument | Meaning |
|---|---|
| `narration` | The raw line, as the bank sent it |
| `bank` | Skip detection and use only this bank's layouts. Pass it whenever you know the account's bank |
| `direction` | Overrides the direction read from the line (use the statement's debit/credit column) |

`UpiTxn` fields: `bank`, `direction`, `rrn`, `name`, `vpa`, `psp`, `bank_code`, `note`, `raw`. Every field except `rrn` and `raw` may be `None`.

### Rules

- **Refuse instead of guessing.** `ValueError` for non-UPI text, a line with no 12-digit RRN, no matching layout, or two banks' layouts that match with different readings.
- **Ambiguous is an answer.** When several banks' layouts match and agree on the fields, the record comes back with `bank=None`.
- Anchors on the stable tokens (`@` in a VPA, the IFSC or 4-letter bank code, the RRN) rather than on separators, because names and notes can contain `-` and `/`.

### Bank coverage

| Bank | Layouts | Confidence | Notes |
|---|---|---|---|
| HDFC | 1 | High | `UPI-NAME-VPA-IFSC-RRN-NOTE`, hyphens inside names handled |
| Axis | 1 | High | `UPI/P2M\|P2A\|P2P/RRN/NAME/...` |
| Kotak | 1 | High | `UPI/NAME/RRN/NOTE` |
| Bank of Baroda | 2 | High | One form carries the `HH:MM:SS` time |
| Yes Bank | 1 | High | Accepts a letter before the RRN and a lowercase bank code |
| ICICI | 2 | High / medium | Older `UPI/RRN/NOTE/VPA/...` and newer `UPI/NAME/VPA/NOTE/BANK/RRN/...` |
| SBI | 1 | Medium | `TO TRANSFER-UPI/DR/RRN/NAME/BANKCODE/VPA/NOTE--`, also the `BY TRANSFER`, `WDL TFR` and `DEP TFR` prefixes |
| AU | 2 | Medium | `AUBL` is AU's own code; the segment after it is an account number |
| IDFC First | 1 | Low | Few public samples |
| PNB | 1 | Low | Payee is a VPA (P2V) or a masked account (P2A) |
| Federal | 2 | Low | `UPI OUT` is inferred from `UPI IN` |
| IndusInd | 1 | Low | Segments after the bank code aren't documented |

Not handled yet: UPI Lite, collect requests, AutoPay mandates, refund narrations, PNB's older form, one Yes Bank variant. The layouts come from public samples, not from real statements, so expect gaps on the low-confidence banks.

---

## `evals/`: upievals

A scorer for two things: a **tagger** (narration → category) and a **money-question agent** (question → value).

### Data (`evals/data/`)

`ledger.jsonl`: 293 synthetic transactions, 1 Sep to 30 Nov 2026, generated from seed `20260901`.

```json
{"id":"t002","date":"2026-09-01","amount":1025,"direction":"debit","bank":"kotak",
 "narration":"UPI/BLINKIT/593149705636/NA","merchant":"Blinkit","person":null,
 "category":"groceries","traps":[]}
```

- `amount` is a positive integer in rupees; `direction` says which way it went.
- Banks: HDFC 84, SBI 63, Axis 60, ICICI 44, Kotak 42.
- 16 categories: `food_delivery` 69, `groceries` 48, `p2p_transfer` 48, `transport` 42, `shopping` 21, `bills_utilities` 9, `fuel` 9, `entertainment` 9, `refund` 8, `health` 6, `investments` 6, `travel` 6, `salary` 3, `rent` 3, `education` 3, `other` 3.

**83 rows (28.3%) are traps**, built to fool a tagger:

| Trap | Rows | What it does |
|---|---|---|
| `alt_handle` | 40 | The merchant pays through a VPA that doesn't contain its name |
| `truncated_name` | 24 | The bank cut the payee name short |
| `swiggy_instamart` | 15 | Instamart is groceries, Swiggy is food delivery, and both narrations say SWIGGY |
| `refund` | 8 | A credit from a merchant that is a refund, not income |
| `shop_like_person` | 7 | A person whose name reads like a business |
| `gateway` | 6 | A payment gateway's name instead of the merchant's |
| `rent_to_person` | 3 | Rent paid to an individual's VPA |

`questions.jsonl`: 51 questions. Each has the SQL that computes its answer from the ledger, so the answers can't drift from the data.

```json
{"id":"q01","question":"How much did I spend on food delivery in September 2026?",
 "answer":10386,"kind":"sum","sql":"SELECT SUM(amount) FROM ledger WHERE ..."}
```

Kinds: `sum` 25, `count` 8, `argmax` 6, `diff` 5, `max` 4, `avg` 2, `min` 1.

### Scoring

```bash
python -m upievals.run --tagger baseline [--json report.json]
```

- **Coverage** = rows the tagger answered / all rows. A tagger may return `None` for "don't know".
- **Accuracy** = correct / answered. Reported for all rows, trap rows and clean rows separately.
- Per category: support, predicted, precision, recall.
- For the QA agent (`score_qa`): accuracy = correct / total. Numbers match within ₹1; strings match case-insensitively.

### Baseline results (keyword rules, `upievals.baseline`)

```text
group      rows  answered  correct  coverage  accuracy
all         293       236      224     80.5%     94.9%
trap         83        66       54     79.5%     81.8%
clean       210       170      170     81.0%    100.0%
```

| Category | Support | Predicted | Precision | Recall |
|---|---|---|---|---|
| food_delivery | 69 | 71 | 91.5% | 94.2% |
| groceries | 48 | 40 | 100.0% | 83.3% |
| shopping | 21 | 22 | 95.5% | 100.0% |
| transport | 42 | 46 | 89.1% | 97.6% |
| fuel | 9 | 8 | 100.0% | 88.9% |
| bills_utilities | 9 | 9 | 100.0% | 100.0% |
| rent | 3 | 1 | 100.0% | 33.3% |
| entertainment | 9 | 8 | 100.0% | 88.9% |
| health | 6 | 6 | 100.0% | 100.0% |
| travel | 6 | 6 | 100.0% | 100.0% |
| education | 3 | 3 | 100.0% | 100.0% |
| investments | 6 | 5 | 100.0% | 83.3% |
| p2p_transfer | 48 | 0 | n/a | 0.0% |
| salary | 3 | 3 | 100.0% | 100.0% |
| refund | 8 | 6 | 100.0% | 75.0% |
| other | 3 | 2 | 100.0% | 66.7% |

Read these honestly:

- **Clean-row 100% is circular.** The baseline's keywords come from the same catalog the generator uses. The trap number (81.8%) is the one that means something.
- **P2P recall is 0%.** Keyword rules can't tell a person from a merchant, and 48 rows are transfers.

To score your own tagger, add a function `(LedgerRow) -> Category | None` to `mTaggers` in `evals/src/upievals/run.py`.

---

## `judge/`: upijudge

A money-question agent that has to prove each answer before it goes out, and says so when it can't.

```text
START → answer → judge ─┬─ pass ───────────────→ END
            ↑           ├─ fail, attempts < 2 → answer
            └───────────┘
                        └─ fail, attempts = 2 → abstain → END
```

### Nodes

**answer.** The model gets the ledger schema (with the banks, merchants and people that appear in it) and writes one read-only SQL query. The query runs, and the model writes a short answer plus a bare `value` using only numbers from the result.

**judge.** Two independent checks:

1. **Grounding** (`check.ungrounded`). Every number in the answer must appear in the query result, within ₹1. Numbers that come from the question itself (a year, a month) are ignored. Signs are ignored on both sides, so "₹3,000 less" is grounded by a `-3000` difference.
2. **Recompute.** A second model call writes its own SQL from the question and schema alone, never seeing the first answer. Its first cell must match `value`: within ₹1 for numbers, case-insensitive for strings.

If either check fails, or the SQL was refused, the reasons go back to **answer** for one more attempt.

**abstain.** After 2 failed attempts the agent answers *"I couldn't verify this answer, so I'm not giving one."* and returns `value: null`, `verdict: "abstain"`.

### SQL safety (`sql.py`)

- Only statements that start with `SELECT` or `WITH`.
- Any `;` left after trimming is refused, so no stacked statements.
- Every query runs on a fresh in-memory SQLite copy of the ledger with `PRAGMA query_only = ON`.
- A refused or failing query becomes a judge failure with its reason, never an exception to the caller.

### Running the judge

| Variable | Required | Example |
|---|---|---|
| `UPIJUDGE_MODEL` | yes | `openai:gpt-4.1-mini`, `anthropic:claude-…`, `ollama:qwen2.5:7b` |
| `UPIJUDGE_TEMPERATURE` | no | defaults to `0` |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | for that provider | |
| `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY` | no | turns on Langfuse tracing |
| `LANGFUSE_HOST` | no | defaults to Langfuse cloud |

The model string goes to LangChain's `init_chat_model` with `temperature=0` unless `UPIJUDGE_TEMPERATURE` says otherwise. For `ollama:` models thinking is turned off, because a thinking model can use up its whole context window before it answers. Install the matching extra: `.[openai]`, `.[anthropic]` or `.[ollama]` (local, no key; needs [Ollama](https://ollama.com) running with the model pulled), and `.[langfuse]` for tracing.

```bash
cd judge
export UPIJUDGE_MODEL=openai:gpt-4.1-mini

python -m upijudge.run --no-judge [--json answer-only.json]   # answer node alone
python -m upijudge.run            [--json judge.json]         # with the judge

python -m upijudge.api            # FastAPI on http://127.0.0.1:8000
```

The two `run` commands score all 51 questions; the difference between them is the judge's effect.

Results with `ollama:qwen3.5:9b` (thinking off, `UPIJUDGE_TEMPERATURE=0.7`) on an RTX 5060 Laptop GPU, one run each:

| | Accuracy | Answered | Abstained | Correct of answered |
|---|---|---|---|---|
| Answer only | 56.9% | 49/51 | 2 | 59.2% |
| With judge | 49.0% | 26/51 | 25 | 96.2% |

The judge gives up 4 correct answers and in exchange removes 19 of the 20 wrong ones. A small local model fails verification often, so it abstains on about half the questions; a stronger model should answer more of them.

### HTTP API

`POST /ask`

```json
{ "question": "How much did I spend on food delivery in September 2026?" }
```

Every response uses one envelope:

```json
{
  "success": true,
  "data": {
    "answer": "You spent ₹10,386 on food delivery in September 2026.",
    "value": 10386,
    "verdict": "pass",
    "sql": "SELECT SUM(amount) FROM ledger WHERE ...",
    "judge_reasons": [],
    "attempts": 1
  },
  "message": "answer verified",
  "trace_id": "3f0c…",
  "timestamp": "2026-12-18T13:00:00Z"
}
```

- `verdict` is `pass`, `fail` or `abstain`. `message` is `"answer verified"` only for `pass`.
- A bad body returns `422`, an internal `ValueError` returns `500`, both with `success: false`, `data: null` and the details in `message`.

---

## `web/`

Ledger and ask pages for the eval data.

| Page | Route | What it does |
|---|---|---|
| Ledger | `/` | Starts on the synthetic sample. Upload your own CSV or JSON statement to swap it in (parsed in the browser, see below). One toolbar holds search, filter pills for month, category, bank and direction (each option shows how many rows it leaves), removable filter chips and an Export menu (CSV or JSON of exactly the rows in view, named `upi-lab-<month or all>.<csv\|json>`). Below it, a spend line chart with a Month view (running spend through the month against the month before) and a Year view (spend per month against the year before), a donut of where the money went by category, then transactions grouped by day with each day's net. Click a row for a side sheet with the fields the parser pulled out of the narration (VPA, RRN, bank code, PSP, note) and why a trap row is a trap |
| Ask | `/ask` | Pick OpenAI or Anthropic with your own key, or Ollama on your machine with no key, pick a model from the list (or Custom for any other model ID), and set the temperature. The judge runs in the browser over whichever ledger is loaded and shows the answer, a verified / not-verified badge, the SQL, the judge's reasons and the attempt count |

CSV format: UTF-8 with BOM (so Excel shows ₹ and names correctly), CRLF line endings, columns `date,amount,direction,bank,merchant,person,category,narration`, debits as negative amounts, RFC 4180 quoting. JSON is the filtered rows as they are in the ledger.

### Upload your own statement

Use the Upload button on the Ledger page. Pick your bank, or leave it on Detect.

- **CSV:** a header row with a date column and a narration or description column, plus either one signed `amount` column or separate debit and credit (withdrawal and deposit) columns. Preamble lines above the header are skipped, so most bank downloads work as they are. An optional `type` or `dr/cr` column sets the direction. This app's own export reads back in too.
- **JSON:** an array, or one object per line, of `{ "date", "narration", "amount", "direction"? }`, or full ledger rows as the Export menu writes them.
- **Dates:** `2026-09-05`, `05/09/2026`, `05-09-26` or `05 Sep 2026` (day first, as Indian banks write them).
- Each narration goes through `web/src/lib/parse.ts`, a TypeScript port of `upiparse` that a test checks against the Python output for 341 narrations. Rows that aren't UPI, or whose bank can't be told, are skipped and counted. Categories come from the same keyword rules as the baseline tagger, so expect mistakes.

### Your data stays in your browser

An uploaded file is read with the browser's `File` API and parsed in this tab's memory. It isn't uploaded, stored or logged, and closing or reloading the tab forgets it. You don't have to take that on trust:

1. **Watch the network.** Open DevTools → Network, clear it, then upload a file. No request leaves the page.
2. **Go offline.** Load the page, turn off Wi-Fi (or tick Offline in DevTools), then upload. It still works, because nothing needs the network.
3. **Read the policy the browser enforces.** `curl -sI https://upi-lab.netlify.app | grep -i content-security-policy` shows `connect-src 'self' https://api.openai.com https://api.anthropic.com http://localhost:* http://127.0.0.1:*`. The browser refuses any other destination, so the page couldn't send your file elsewhere even if it tried. `web/tests/csp.test.ts` keeps that list fixed.
4. **Read the code.** The whole path is `web/src/components/upload.tsx` → `web/src/lib/upload.ts` → `web/src/stores/ledger.ts`.

Asking a question is the one time data leaves the tab: the judge sends your question and the query results to the provider you picked. With Ollama, that's your own machine.

### Run the judge in the browser with Ollama

No key and no cost. Start Ollama so the page may call it, pull a model, then choose Ollama on the Ask page:

```bash
OLLAMA_ORIGINS=https://upi-lab.netlify.app ollama serve
ollama pull qwen3.5:9b
```

Chrome may ask to let the site reach devices on your local network; allow it. Thinking is turned off for local models, because a thinking model can use its whole context window before it answers. The temperature box works for every provider (Anthropic accepts 0 to 1).

### How it's wired

- The ledger and questions are imported at build time from `evals/data` through the `@data` alias (`?raw`) and validated with Zod. There's no backend for the ledger, so the Ledger page and its export work without the judge running.
- The Ask page runs a TypeScript port of `upijudge` in the browser: LangGraph.js with the same prompts, nodes, retry and abstain rules, and sql.js (SQLite in wasm) with the same read-only guard. The judge code and the wasm load on the first question, and only the SDK of the provider you picked is downloaded.
- The visitor's key lives in a Zustand store in memory only (no storage, never logged) and goes only to the provider they picked. Default models: `gpt-4.1-mini` and `claude-haiku-4-5`, editable on the page.
- The Python judge and its `POST /ask` API are unchanged and still the reference.
- Zustand stores (with immer) hold the loaded ledger (sample or upload, memory only), the filters, the model settings and the appearance (System, Light or Dark, saved in `localStorage`).
- The UI follows Apple's Human Interface Guidelines: system colours and grouped backgrounds for light and dark, SF fonts, segmented controls, large titles, a translucent header and a tab bar on phones.

### Stack

React 19, Vite, TypeScript (strict), TanStack Router (file routes, `_layout` shell with `index` and `ask`), TanStack Table (day grouping and sums), TanStack Query, Zustand + immer, Zod, Tailwind CSS v4, class-variance-authority, Phosphor icons, Vitest.

```text
web/src/
├── routes/      __root, _layout (shell + nav), _layout.index, _layout.ask
├── components/  ui/ (badge, button, input, select, segmented, popover, line, page), toolbar, activity, sheet, avatar, charts, donut, upload, answer, key, theme
├── hooks/       ask (TanStack Query mutation running the browser judge), theme
├── stores/      ledger, filters, key, theme (Zustand + immer; ledger and key are memory only)
├── schema/      ledger, ask, theme (Zod; all data types are z.infer)
├── constants/   provider, links
└── lib/         data, ledger, spend, category, export, upload, csv, parse + layouts (upiparse port), tag, judge, sql, check, model, theme
```

```bash
npm run dev        # dev server
npm run typecheck  # tsc -b --noEmit
npm test           # vitest
npm run build      # typecheck + production build to dist/
```

---

## Tests

| Package | Command | Count | Covers |
|---|---|---|---|
| parse | `pytest -q` | 98 | Every bank layout field by field, detection, ambiguity, every refusal path |
| evals | `pytest -q` | 357 | The generator is deterministic, every narration parses back as its own bank, every answer matches its SQL, ledger shape and trap share, scorer math |
| judge | `pytest -q` | 16 | Pass on first try, a made-up number caught and fixed on retry, abstain after two disagreements, refused SQL as a judge fail, question numbers ignored by grounding, API envelope on pass, abstain and bad body, model and Langfuse config. Uses a scripted fake chat model, no network |
| web | `npm test` | 466 | CSV escaping, BOM, signed amounts, JSON, file names, every filter, category totals and donut slices, running and monthly spend series, ₹ formatting, data parsing; the browser judge's SQL guard, grounding, retry and abstain paths, and all 51 eval queries run through sql.js; the TypeScript parser against the Python one on 341 narrations; statement upload (CSV, JSON, dates, amounts); appearance; the CSP |

CI runs all four on every push to `main` and every pull request.

---

## Known limits

- ⚠ **The judge results come from one run of one small local model** (`qwen3.5:9b`). Its 16 unit tests use a stand-in model.
- ⚠ **The data is synthetic.** Narration layouts come from public samples; real statements will have shapes this hasn't seen.
- **SQLite, not Postgres**, in the judge. Fine for one user's ledger; a production version would run against the real store with row-level scoping.
- The schema prompt lists the merchant and person names found in the ledger. That's fine at 293 rows; at real scale it would need retrieval.
- Grounding ignores signs, so a number with the wrong sign can still pass grounding (the recompute check still has to agree).
- Uploaded statements are tagged by keyword rules only, and rows that aren't UPI are skipped.

## Next

- Test the parser on real statements, starting with the low-confidence banks.
- Replace the keyword baseline with a small model and measure it on the trap rows.
- Add questions the agent *should* refuse, and score the judge on those too.

## License

[MIT](LICENSE) © 2026 Debojit Saha
