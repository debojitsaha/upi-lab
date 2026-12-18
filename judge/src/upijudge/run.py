import argparse
import asyncio
from pathlib import Path

from upievals.data import load_ledger, load_questions
from upievals.score import format_qa_report, score_qa

from upijudge.graph import ask, build_graph
from upijudge.llm import make_model
from upijudge.sql import mDataDir


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m upijudge.run")
    parser.add_argument("--no-judge", action="store_true", help="run the answer node alone, for comparison")
    parser.add_argument("--json", type=Path, help="also write the report as JSON to this path")
    args = parser.parse_args()
    judged: bool = not args.no_judge
    out: Path | None = args.json
    graph = build_graph(make_model(), load_ledger(mDataDir / "ledger.jsonl"), judged)
    # score_qa calls the agent synchronously; one Runner keeps every question on the same event loop
    with asyncio.Runner() as runner:
        report = score_qa("judge" if judged else "answer-only",
                          lambda question: runner.run(ask(graph, question)).value,
                          load_questions(mDataDir / "questions.jsonl"))
    print(format_qa_report(report))
    if out is not None:
        out.write_text(report.model_dump_json(indent=2) + "\n")


if __name__ == "__main__":
    main()
