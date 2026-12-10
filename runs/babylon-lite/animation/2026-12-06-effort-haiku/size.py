#!/usr/bin/env python3
"""What size of run would settle rule 4, asked of made-up subjects. It changes no file.

    size.py            how often each answer comes, at several numbers of drills and of tries
    size.py counts     rule 4 and the pairs beside it, by counts other than the check's: see README.md, "What came"

Written 2026-12-07 by Claude Fable 5.2, after every try was graded and read, from a script of the review's.
It was not fixed before the run, and it decides nothing.

The made-up subjects pass each drill at a rate taken from this run: at `low`, the share of the six tries of
`merged-low` and `merged-low-b` that passed it; at `max`, the share of the three tries of `merged-max`. So it
asks what the rule would say if those shares were the true rates. They are not known to be. A run of made-up
drills draws its drills anew from the 24, with replacement.

Changed 2026-12-07, after the run's second review. It no longer takes the 24 drills in order to make 48: that
counted each drill twice as two units. `counts` now also gives rule 3 with the tries left out that died on the
name the package does not export, the form `2026-11-19-animation-docs` fixed for that fault.

Corrected 2026-12-07 by Claude Opus 5.5, after the run's third review: the column taken out had four cells.
At 24 drills it took these 24 in order, each once, and made up only the tries: that held the drills fixed. Only
its cell at 48 drills counted each drill twice.
"""
import collections
import copy
import random
import sys

import effort
from effort import rule

MATTERS = effort.RUN["matters"] if "matters" in effort.RUN else 0.25
P = {arm: {t: [x["passed"] for x in rows] for t, rows in effort.tries_of(arm).items()} for arm in effort.ARMS}
DRILLS = sorted(P["merged-low"])


def made_up():
    rng = random.Random(7)
    low = {d: (sum(P["merged-low"][d]) + sum(P["merged-low-b"][d])) / 6 for d in DRILLS}
    top = {d: sum(P["merged-max"][d]) / 3 for d in DRILLS}
    print(f"rates taken from the run: `low` {sum(low.values()) / 24:.3f}, `max` {sum(top.values()) / 24:.3f}")

    def sim(drills, tries, runs=400, draws=1000):
        seen = collections.Counter()
        for _ in range(runs):
            picked = [rng.choice(DRILLS) for _ in range(drills)]
            one = {i: [rng.random() < low[d] for _ in range(tries)] for i, d in enumerate(picked)}
            two = {i: [rng.random() < top[d] for _ in range(tries)] for i, d in enumerate(picked)}
            seen[rule.passes_rule(one, two, random.Random(rng.random()), MATTERS, draws)[3].split(":")[0]] += 1
        return "; ".join(f"{k} {round(100 * v / runs)}%" for k, v in sorted(seen.items()))

    for drills, tries in ((24, 3), (24, 9), (24, 30), (48, 3), (48, 9), (72, 3), (96, 3)):
        print(f"  drills drawn anew: {drills} drills, {tries} tries: {sim(drills, tries)}")


def ask(label, one, two):
    mean, low, high, answer, up, down = rule.passes_rule(one, two, random.Random(rule.SEED), MATTERS)
    print(f"  {label:36} {mean:+.3f} ({low:+.3f} to {high:+.3f}); {up} up and {down} down: {answer}")


def counts():
    def block(title, table):
        print(title + ": " + ", ".join(f"{arm} {sum(sum(v) for v in table[arm].values())}" for arm in table))
        for a, b in (("merged-low", "merged-max"), ("merged-low-b", "merged-max"), ("merged-medium", "merged-max"),
                     ("merged-low", "names-low"), ("merged-medium", "names-medium"), ("merged-max", "names-max"),
                     ("names-low", "names-max")):
            ask(f"{a} against {b}", table[a], table[b])

    block("As graded", P)
    moved = copy.deepcopy(P)
    moved["merged-low"]["AG6"][1] = moved["merged-low"]["AG8"][1] = True
    block("With `merged-low/AG6/2` and `merged-low/AG8/2`, right values written outside `app`, counted as passes", moved)
    first = copy.deepcopy(P)
    for arm, tries in (("merged-low", (1, 3)), ("merged-medium", (1, 3)), ("merged-max", (1, 2))):
        for n in tries:
            first[arm]["AM1"][n - 1] = True
    block("With the six `AM1` tries that failed on the length of the first frame alone counted as passes", first)
    named = copy.deepcopy(P)
    for arm in ("names-low", "names-medium", "names-max"):
        for task in DRILLS:
            for n in (1, 2, 3):
                grade = f"{effort.HERE}/tries/{arm}/{task}/{n}/grade.txt"
                if "getAnimationGroupOwner is not a function" in open(grade, encoding="utf-8").read():
                    named[arm][task][n - 1] = True
    block("With every try that died on `getAnimationGroupOwner` counted as a pass: the most they could be", named)
    print("With those tries left out of the arm without notes; a drill with no try left is left out of its pair")
    for step in ("low", "medium", "max"):
        bare = {}
        for task in DRILLS:
            kept = [P[f"names-{step}"][task][n - 1] for n in (1, 2, 3) if not named[f"names-{step}"][task][n - 1]
                    or P[f"names-{step}"][task][n - 1]]
            if kept:
                bare[task] = kept
        notes = {task: P[f"merged-{step}"][task] for task in bare}
        print(f"  names-{step} passes {sum(sum(v) for v in bare.values())} of {sum(len(v) for v in bare.values())}, "
              f"on {len(bare)} drills")
        ask(f"merged-{step} against names-{step}", notes, bare)


if __name__ == "__main__":
    counts() if sys.argv[1:] == ["counts"] else made_up()
