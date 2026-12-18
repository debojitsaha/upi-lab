import os

from langchain_core.language_models import BaseChatModel
from langchain_core.runnables import RunnableConfig


def make_model() -> BaseChatModel:
    name = os.environ.get("UPIJUDGE_MODEL")
    if not name:
        raise ValueError("UPIJUDGE_MODEL is not set; give a provider:model string such as openai:gpt-4.1-mini")
    # lazy: `langchain` and the provider package come with the openai, anthropic or ollama extra
    from langchain.chat_models import init_chat_model

    return init_chat_model(name, temperature=0)


def run_config() -> RunnableConfig:
    if not (os.environ.get("LANGFUSE_PUBLIC_KEY") and os.environ.get("LANGFUSE_SECRET_KEY")):
        return {}
    # lazy: langfuse is an optional extra; the handler reads its keys and host from the environment
    from langfuse.langchain import CallbackHandler

    return {"callbacks": [CallbackHandler()]}
