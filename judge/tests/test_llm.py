import pytest

from upijudge.llm import make_model, run_config


def test_make_model_needs_the_env_var(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("UPIJUDGE_MODEL", raising=False)
    with pytest.raises(ValueError, match="UPIJUDGE_MODEL"):
        make_model()


def test_no_langfuse_callback_without_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("LANGFUSE_PUBLIC_KEY", raising=False)
    monkeypatch.delenv("LANGFUSE_SECRET_KEY", raising=False)
    assert "callbacks" not in run_config()
