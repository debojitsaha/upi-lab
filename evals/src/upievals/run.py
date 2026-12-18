import argparse
from pathlib import Path

from upievals.baseline import tag
from upievals.data import load_ledger, mDataDir
from upievals.score import Tagger, format_tag_report, score_tagger

mTaggers: dict[str, Tagger] = {"baseline": tag}


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m upievals.run")
    parser.add_argument("--tagger", required=True, choices=sorted(mTaggers))
    parser.add_argument("--json", type=Path, help="also write the report as JSON to this path")
    args = parser.parse_args()
    name: str = args.tagger
    out: Path | None = args.json
    report = score_tagger(name, mTaggers[name], load_ledger(mDataDir / "ledger.jsonl"))
    print(format_tag_report(report))
    if out is not None:
        out.write_text(report.model_dump_json(indent=2) + "\n")


if __name__ == "__main__":
    main()
