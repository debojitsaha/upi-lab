from collections.abc import Callable

from upievals.models import Category, CategoryStats, GroupStats, LedgerRow, QaReport, Question, TagReport

type Tagger = Callable[[str], str | None]
type Agent = Callable[[str], float | str | None]


def group_stats(pairs: list[tuple[LedgerRow, str | None]]) -> GroupStats:
    answered = [(row, guess) for row, guess in pairs if guess is not None]
    correct = sum(1 for row, guess in answered if guess == row.category)
    return GroupStats(
        rows=len(pairs),
        answered=len(answered),
        correct=correct,
        coverage=len(answered) / len(pairs) if pairs else 0.0,
        accuracy=correct / len(answered) if answered else None,
    )


def score_tagger(name: str, tagger: Tagger, rows: list[LedgerRow]) -> TagReport:
    pairs = [(row, tagger(row.narration)) for row in rows]
    categories: list[CategoryStats] = []
    for category in Category:
        support = sum(1 for row, _ in pairs if row.category == category)
        predicted = sum(1 for _, guess in pairs if guess == category)
        hits = sum(1 for row, guess in pairs if guess == category and row.category == category)
        categories.append(CategoryStats(
            category=category,
            support=support,
            predicted=predicted,
            precision=hits / predicted if predicted else None,
            recall=hits / support if support else None,
        ))
    return TagReport(
        tagger=name,
        overall=group_stats(pairs),
        trap=group_stats([(row, guess) for row, guess in pairs if row.traps]),
        clean=group_stats([(row, guess) for row, guess in pairs if not row.traps]),
        categories=categories,
    )


def score_qa(name: str, agent: Agent, questions: list[Question]) -> QaReport:
    answered = 0
    correct = 0
    for question in questions:
        got = agent(question.question)
        if got is None:
            continue
        answered += 1
        expected = question.answer
        if isinstance(expected, str):
            correct += isinstance(got, str) and got.strip().casefold() == expected.casefold()
        else:
            # numbers count as right within one rupee
            correct += not isinstance(got, str) and abs(got - expected) <= 1
    return QaReport(
        agent=name,
        total=len(questions),
        answered=answered,
        correct=correct,
        coverage=answered / len(questions),
        accuracy=correct / len(questions),
    )


def pct(value: float | None) -> str:
    return "n/a" if value is None else f"{value * 100:.1f}%"


def format_tag_report(report: TagReport) -> str:
    lines = [
        f"tagger: {report.tagger}",
        "",
        f"{'group':<8}{'rows':>7}{'answered':>10}{'correct':>9}{'coverage':>10}{'accuracy':>10}",
    ]
    for label, stats in (("all", report.overall), ("trap", report.trap), ("clean", report.clean)):
        lines.append(
            f"{label:<8}{stats.rows:>7}{stats.answered:>10}{stats.correct:>9}"
            f"{pct(stats.coverage):>10}{pct(stats.accuracy):>10}"
        )
    lines += ["", f"{'category':<17}{'support':>8}{'predicted':>10}{'precision':>11}{'recall':>9}"]
    for item in report.categories:
        lines.append(
            f"{item.category:<17}{item.support:>8}{item.predicted:>10}{pct(item.precision):>11}{pct(item.recall):>9}"
        )
    return "\n".join(lines)


def format_qa_report(report: QaReport) -> str:
    return "\n".join([
        f"agent: {report.agent}",
        "",
        f"{'questions':>9}{'answered':>10}{'correct':>9}{'coverage':>10}{'accuracy':>10}",
        (f"{report.total:>9}{report.answered:>10}{report.correct:>9}"
         f"{pct(report.coverage):>10}{pct(report.accuracy):>10}"),
    ])
