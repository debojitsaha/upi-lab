from collections.abc import Sequence

from langchain_core.language_models import LanguageModelInput
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage
from langchain_core.runnables import Runnable

class ScriptedModel(GenericFakeChatModel):
    # with_structured_output only needs bind_tools to exist; each queued AIMessage already carries the tool call
    def bind_tools(
        self, tools: Sequence[object], *, tool_choice: str | None = None, **kwargs: object
    ) -> Runnable[LanguageModelInput, AIMessage]:
        return self


def sql(text: str) -> AIMessage:
    return AIMessage(content="", tool_calls=[{"name": "SqlDraft", "args": {"sql": text}, "id": "sql"}])


def said(answer: str, value: int | float | str) -> AIMessage:
    return AIMessage(content="", tool_calls=[{"name": "AnswerDraft", "args": {"answer": answer, "value": value},
                                               "id": "answer"}])


def scripted(*messages: AIMessage) -> ScriptedModel:
    return ScriptedModel(messages=iter(messages))


mQuestion = "How much did I spend on food delivery in September 2026?"
mAnswerSql = ("SELECT SUM(amount) FROM ledger WHERE direction = 'debit' AND category = 'food_delivery' "
              "AND substr(date, 1, 7) = '2026-09'")
mAuditSql = ("SELECT SUM(amount) FROM ledger WHERE category = 'food_delivery' AND direction = 'debit' "
             "AND date LIKE '2026-09%'")
mGrocerySql = ("SELECT SUM(amount) FROM ledger WHERE category = 'groceries' AND direction = 'debit' "
               "AND date LIKE '2026-09%'")
mRight = said("You spent ₹10,386 on food delivery in September 2026.", 10386)
