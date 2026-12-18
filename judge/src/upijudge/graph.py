from langchain_core.language_models import BaseChatModel
from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph
from upievals.models import Category, LedgerRow

from upijudge.check import mTolerance, ungrounded
from upijudge.llm import run_config
from upijudge.models import AnswerDraft, SqlDraft, State
from upijudge.sql import run_sql

type Graph = CompiledStateGraph[State, None, State, State]
type Update = dict[str, object]

mMaxAttempts = 2
mAbstainMessage = "I couldn't verify this answer, so I'm not giving one."
mSqlPrompt = (
    "You turn a question about the user's UPI transactions into one read-only SQLite query. "
    "Write a single SELECT (WITH ... SELECT is fine) whose first row and first column is the answer."
)
mAuditPrompt = (
    "You audit answers about the user's UPI transactions by computing them yourself. "
    "Write a single read-only SQLite SELECT (WITH ... SELECT is fine) whose first row and first column is the answer."
)
mAnswerPrompt = (
    "Answer the user's money question in one or two short sentences. Amounts are in rupees (₹). "
    "Use only numbers that appear in the query result; do not add counts, dates or totals it does not contain. "
    "Also give the final value: the bare number, or the name, exactly as the result has it."
)


def build_graph(model: BaseChatModel, rows: list[LedgerRow], judged: bool = True) -> Graph:
    banks = sorted({row.bank.value for row in rows})
    merchants = sorted({row.merchant for row in rows if row.merchant})
    people = sorted({row.person for row in rows if row.person})
    schema = "\n".join([
        "SQLite table `ledger`, one row per UPI transaction:",
        "- id TEXT",
        "- date TEXT, ISO YYYY-MM-DD",
        "- amount INTEGER, whole rupees, always positive",
        "- direction TEXT, 'debit' (money out) or 'credit' (money in)",
        f"- bank TEXT, one of: {', '.join(banks)}",
        "- narration TEXT, the raw bank statement line",
        f"- merchant TEXT or NULL, one of: {', '.join(merchants)}",
        f"- person TEXT or NULL, the person paid or paid by, one of: {', '.join(people)}",
        f"- category TEXT, one of: {', '.join(category.value for category in Category)}",
    ])
    write_sql = model.with_structured_output(SqlDraft)
    write_answer = model.with_structured_output(AnswerDraft)

    async def answer(state: State) -> Update:
        prompt = state.question
        if state.reasons:
            failures = "\n".join(f"- {reason}" for reason in state.reasons)
            prompt += f"\n\nA previous attempt ran:\n{state.sql}\nand failed verification:\n{failures}\nFix it."
        draft = SqlDraft.model_validate(
            await write_sql.ainvoke([("system", f"{mSqlPrompt}\n\n{schema}"), ("human", prompt)])
        )
        attempt: Update = {"sql": draft.sql, "attempts": state.attempts + 1}
        try:
            result = run_sql(rows, draft.sql)
        except ValueError as error:
            # the judge turns this into a fail, so the retry sees why
            return attempt | {"rows": [], "error": str(error), "answer": "", "value": None}
        said = AnswerDraft.model_validate(await write_answer.ainvoke([
            ("system", mAnswerPrompt),
            ("human", f"Question: {state.question}\nSQL: {draft.sql}\nResult rows: {result}"),
        ]))
        return attempt | {"rows": result, "error": None, "answer": said.answer, "value": said.value}

    async def judge(state: State) -> Update:
        if state.error is not None:
            return {"verdict": "fail", "reasons": [f"the answer's query was refused: {state.error}"]}
        reasons = [
            f"{number:.15g} in the answer is not in the query result"
            for number in ungrounded(state.answer, state.question, state.rows)
        ]
        draft = SqlDraft.model_validate(
            await write_sql.ainvoke([("system", f"{mAuditPrompt}\n\n{schema}"), ("human", state.question)])
        )
        try:
            check = run_sql(rows, draft.sql)
        except ValueError as error:
            reasons.append(f"the independent query was refused: {error}")
        else:
            value = state.value
            other = check[0][0] if check else None
            if isinstance(value, str) or isinstance(other, str):
                same = (isinstance(value, str) and isinstance(other, str)
                        and value.strip().casefold() == other.strip().casefold())
            else:
                same = value is not None and other is not None and abs(value - other) <= mTolerance
            if not same:
                reasons.append(f"an independent query got {other!r} but the answer says {state.value!r}")
        return {"verdict": "fail" if reasons else "pass", "reasons": reasons}

    async def abstain(state: State) -> Update:
        return {"verdict": "abstain", "answer": mAbstainMessage, "value": None}

    def route(state: State) -> str:
        if state.verdict == "pass":
            return END
        return "answer" if state.attempts < mMaxAttempts else "abstain"

    graph = StateGraph(State)
    graph.add_node("answer", answer)
    graph.add_edge(START, "answer")
    if not judged:
        graph.add_edge("answer", END)
        return graph.compile()
    graph.add_node("judge", judge)
    graph.add_node("abstain", abstain)
    graph.add_edge("answer", "judge")
    graph.add_conditional_edges("judge", route, ["answer", "abstain", END])
    graph.add_edge("abstain", END)
    return graph.compile()


async def ask(graph: Graph, question: str) -> State:
    return State.model_validate(await graph.ainvoke(State(question=question), config=run_config()))
