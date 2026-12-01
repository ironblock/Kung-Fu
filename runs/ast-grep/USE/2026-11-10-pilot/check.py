#!/usr/bin/env python3
"""Check that this run's README.md, the pilot's, says what the grader finds. (This line said `pilot/README.md` until the
move to discs, 2026-12-01.)

Usage: check.py <ast-grep binary>

The README gives each arm's total, "on the code as it is now", and lists every answer that
did not pass. This grades each pass under `passes/` as `grade.py` does, and compares:

  - the arms: each directory under `passes/` has a row in the table of totals, and each row a
    directory;
  - each arm's total, as "N of M";
  - the answers that did not pass, as pairs of arm and task, against the table under
    "## Every answer that did not pass".

It prints one line for each arm, then each difference, and exits with 1 when there is one.
`grade.py` itself exits with 0 whatever it finds, so this is what holds the README to it.
Added 2026-12-01 by Claude Opus 5.5.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import grade  # noqa: E402

TOTALS = "passed, on the code as it is now"
FAILURES = "## Every answer that did not pass"


def cells(line):
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def table_after(lines, start):
    """The rows of the first table at or after line `start`: its header, then its rows."""
    i = start
    while i < len(lines) and not lines[i].startswith("|"):
        i += 1
    rows = []
    while i < len(lines) and lines[i].startswith("|"):
        rows.append(cells(lines[i]))
        i += 1
    if len(rows) < 2:
        sys.exit(f"check.py: no table after line {start + 1} of README.md")
    return rows[0], [row for row in rows[2:]]


def readme(path):
    lines = open(path, encoding="utf-8").read().split("\n")
    heads = [i for i, line in enumerate(lines) if line.startswith("|") and TOTALS in cells(line)]
    if len(heads) != 1:
        sys.exit(f"check.py: README.md has {len(heads)} tables with a column \"{TOTALS}\", not one")
    header, rows = table_after(lines, heads[0])
    column = header.index(TOTALS)
    totals = {}
    for row in rows:
        if row[0] in totals:
            sys.exit(f"check.py: the arm {row[0]} has two rows in the table of totals")
        totals[row[0]] = row[column]
    heads = [i for i, line in enumerate(lines) if line.strip() == FAILURES]
    if len(heads) != 1:
        sys.exit(f"check.py: README.md has {len(heads)} headings \"{FAILURES}\", not one")
    header, rows = table_after(lines, heads[0])
    if header[:2] != ["arm", "task"]:
        sys.exit(f"check.py: the table under \"{FAILURES}\" does not start with the columns arm and task")
    failures = {(row[0], row[1]) for row in rows}
    return totals, failures


def main():
    if len(sys.argv) != 2 or sys.argv[1].startswith("-"):
        sys.exit("usage: check.py <ast-grep binary>")
    binary = os.path.abspath(sys.argv[1])
    said_totals, said_failures = readme(os.path.join(HERE, "README.md"))
    passes = os.path.join(HERE, "passes")
    arms = sorted(name for name in os.listdir(passes) if os.path.isdir(os.path.join(passes, name)))
    wrong = []
    found = set()
    for arm in arms:
        results = grade.grade(binary, os.path.join(passes, arm, "answers.txt"))
        total = f"{sum(v == 'pass' for v, _, _ in results.values())} of {len(results)}"
        found |= {(arm, task) for task, (verdict, _, _) in results.items() if verdict != "pass"}
        print(f"{arm}: {total} pass; README.md says {said_totals.get(arm, 'nothing')}")
        if said_totals.get(arm) != total:
            wrong.append(f"{arm}: the grader finds {total}, README.md says {said_totals.get(arm, 'nothing')}")
    for arm in sorted(set(said_totals) - set(arms)):
        wrong.append(f"{arm}: README.md gives a total, and there is no such directory under passes/")
    for arm, task in sorted(found - said_failures):
        wrong.append(f"{arm} {task}: did not pass, and README.md does not list it")
    for arm, task in sorted(said_failures - found):
        wrong.append(f"{arm} {task}: README.md lists it as not passing, and it passes")
    for line in wrong:
        print(f"WRONG {line}")
    print("README.md says what the grader finds" if not wrong else f"{len(wrong)} WRONG")
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
