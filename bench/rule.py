#!/usr/bin/env python3
"""The rule that compares two arms by how often each passed, with the task as the unit.

This file stands alone. It reads one JSON file, and it needs nothing else of the bench, and nothing
but Python. `box.py compare` and the runs' own scripts ask the same function, `passes_rule`.

    python3 rule.py compare FILE [--first ARM --second ARM] [--matters 0.25] [--seed N] [--draws N]
    python3 rule.py simulate --tasks N --tries N [--matters 0.25] [--runs 400] [--draws 1000]
    python3 rule.py selfcheck

FILE holds each arm's tries, task by task. A try is `true` if it passed, and `false` if it did not:

    {"with-note": {"T1": [true, true, false], "T2": [true, true, true]},
     "plain":     {"T1": [false, false, false], "T2": [true, false, true]}}

With two arms in the file, `compare` sets the first against the second. With more, name the two.

**The rule.** For each task that both arms hold, take the share of tries the first arm passed, less the
share the second passed. The answer is the mean of those differences over the tasks. For its interval,
the tasks are drawn again, with replacement, `--draws` times, and the middle 95% of the means is kept.
`--matters` is the size of difference that would matter: fix it before the run. Then:

- "shown": the mean is as large as the size that matters, and the interval does not hold 0.
- "no difference as large as" that size: the whole interval lies inside it, on both sides of 0.
- "cannot tell": anything else.

**The task is the unit, and a try is not.** Tries at one task rise and fall together. So more tries at
the same tasks do not make the interval narrower, and only more tasks do. A test that counts each try
as a unit says more than the tries can carry. `selfcheck` shows the first of these.

**Try the rule before the run.** `simulate` asks it about made-up subjects whose pass rates are chosen,
at your number of tasks and tries, and prints how often each answer comes. If two arms with the same
rates are often told apart, or two arms far apart are often not, the run is too small for the rule.
Run one arm twice as well, with nothing changed, and give both rounds to `compare`.

A try that was cut off, or lost, is not left out by this file: decide before the run whether it is a
failure, and write it as one.
"""
import argparse
import json
import random
import sys

DRAWS = 10000
SEED = 20261115  # the seed `box.py compare` starts its draws from


def interval(values):
    values = sorted(values)
    return values[int(0.025 * len(values))], values[int(0.975 * len(values)) - 1]


def passes_rule(first, second, rng, matters=0.25, draws=None):
    """first, second: task -> list of True/False. The tasks both hold are the units."""
    names = sorted(set(first) & set(second))
    diffs = [sum(first[t]) / len(first[t]) - sum(second[t]) / len(second[t]) for t in names]
    mean = sum(diffs) / len(diffs)
    drawn = []
    for _ in range(DRAWS if draws is None else draws):
        pick = [diffs[rng.randrange(len(diffs))] for _ in diffs]
        drawn.append(sum(pick) / len(pick))
    low, high = interval(drawn)
    size = "a quarter" if matters == 0.25 else f"{matters:g}"
    if abs(mean) >= matters and (low > 0 or high < 0):
        answer = "shown: the first passes more" if mean > 0 else "shown: the first passes less"
    elif low > -matters and high < matters:
        answer = f"no difference as large as {size}"
    else:
        answer = "cannot tell"
    return mean, low, high, answer, sum(d > 0 for d in diffs), sum(d < 0 for d in diffs)


def made_up(count_tasks, tries, matters, rng, draws=1000, times=400):
    """Print how often each answer comes for made-up subjects whose pass rates are chosen."""
    names = [f"T{i}" for i in range(1, count_tasks + 1)]

    def run_pass(a, b):
        count = {}
        for _ in range(times):
            first = {t: [rng.random() < p for _ in range(tries)] for t, p in zip(names, a)}
            second = {t: [rng.random() < p for _ in range(tries)] for t, p in zip(names, b)}
            answer = passes_rule(first, second, random.Random(rng.random()), matters, draws)[3].split(":")[0]
            count[answer] = count.get(answer, 0) + 1
        return "; ".join(f"{k} {round(100 * v / times)}%" for k, v in sorted(count.items()))

    k = count_tasks
    third = max(1, k // 3)
    print(f"Passing, {k} tasks, {tries} tries each in each arm; how often each answer comes in {times} made-up runs")
    for label, a, b in [
        ("both pass every task 9 times in 10", [0.9] * k, [0.9] * k),
        ("both pass every task half the time", [0.5] * k, [0.5] * k),
        ("first 0.9, second 0.6, on every task", [0.9] * k, [0.6] * k),
        ("first 0.9, second 0.4, on every task", [0.9] * k, [0.4] * k),
        (f"first 1.0 and second 0.0 on {third} tasks, both 0.9 on the rest",
         [1] * third + [0.9] * (k - third), [0] * third + [0.9] * (k - third)),
        ("first 1.0 and second 0.0 on one task, both 0.9 on the rest", [1] + [0.9] * (k - 1), [0] + [0.9] * (k - 1)),
    ]:
        print(f"  {label}: {run_pass(a, b)}")


# ------------------------------------------------------------------------------------------- commands

def arms_of(path):
    with open(path) as file:
        whole = json.load(file)
    if not isinstance(whole, dict) or not whole:
        sys.exit(f"{path}: the file must hold an object with an entry for each arm")
    for arm, tasks in whole.items():
        if not isinstance(tasks, dict) or not tasks:
            sys.exit(f"{path}: the arm {arm!r} must hold an entry for each task")
        for task, tries in tasks.items():
            if not isinstance(tries, list) or not tries or not all(t is True or t is False for t in tries):
                sys.exit(f"{path}: {arm}/{task} must be a list of true and false, with one try or more")
    return whole


def compare(args):
    whole = arms_of(args.file)
    if args.first is None and args.second is None and len(whole) == 2:
        first_name, second_name = list(whole)
    elif args.first in whole and args.second in whole and args.first != args.second:
        first_name, second_name = args.first, args.second
    else:
        sys.exit(f"name two of the file's arms with --first and --second: {', '.join(whole)}")
    first, second = whole[first_name], whole[second_name]
    both = sorted(set(first) & set(second))
    if not both:
        sys.exit("the two arms share no task")
    alone = sorted(set(first) ^ set(second))
    width = max(len(t) for t in both)
    print(f"{'task':{width}s}  {first_name}  {second_name}")
    for t in both:
        print(f"{t:{width}s}  {sum(first[t])} of {len(first[t])}  {sum(second[t])} of {len(second[t])}")
    if alone:
        print(f"left out, as only one arm holds them: {', '.join(alone)}")
    mean, low, high, answer, up, down = passes_rule(first, second, random.Random(args.seed), args.matters, args.draws)
    print(f"\n{first_name} against {second_name}, {len(both)} tasks: {mean:+.2f} ({low:+.2f} to {high:+.2f}); "
          f"tasks where the first passed more {up}, less {down}: {answer}")
    tries = max(len(v) for v in list(first.values()) + list(second.values()))
    print(f"\nThe task is the unit: {len(both)} tasks, however many tries. To see what the rule can tell at this size:"
          f"\n  python3 rule.py simulate --tasks {len(both)} --tries {tries} --matters {args.matters:g}")


def simulate(args):
    if args.tasks < 1 or args.tries < 1:
        sys.exit("--tasks and --tries must each be 1 or more")
    made_up(args.tasks, args.tries, args.matters, random.Random(1), args.draws, args.runs)


def selfcheck(args):
    def ask(first, second, matters=0.25):
        return passes_rule(first, second, random.Random(SEED), matters)

    def same(got, want, what):
        if got != want:
            sys.exit(f"selfcheck: {what}: got {got!r}, expected {want!r}")

    tasks = [f"T{i}" for i in range(1, 7)]
    every = {t: [True] * 3 for t in tasks}
    none = {t: [False] * 3 for t in tasks}
    same(ask(every, none)[3], "shown: the first passes more", "an arm that passes all against one that passes none")
    same(ask(none, every)[3], "shown: the first passes less", "the same two, the other way round")
    same(ask(every, every)[:4], (0.0, 0.0, 0.0, "no difference as large as a quarter"), "an arm against itself")
    same(ask(every, every, 0.1)[3], "no difference as large as 0.1", "the size that matters, in the answer's words")

    # One task of six carries the whole difference. The mean is 1/6, under a quarter, and the draws can
    # hold that task twice or more, so the interval reaches past a quarter: the rule cannot tell.
    one = dict(every, T1=[False] * 3)
    mean, low, high, answer, up, down = ask(every, one)
    same((round(mean, 4), up, down, answer), (0.1667, 1, 0, "cannot tell"), "one task of six carries it all")

    # The task is the unit: ten times the tries at the same shares gives the same mean and the same interval.
    few_a = {t: [True, True, False] for t in tasks}
    few_b = {t: [True, False, False] for t in tasks[:3]} | {t: [True, True, False] for t in tasks[3:]}
    many_a = {t: tries * 10 for t, tries in few_a.items()}
    many_b = {t: tries * 10 for t, tries in few_b.items()}
    same(ask(many_a, many_b), ask(few_a, few_b), "more tries at the same tasks")

    # A task that only one arm holds is left out.
    same(ask(dict(every, T9=[True]), none), ask(every, none), "a task that only one arm holds")

    # The interval: the middle 95% of 1,000 values.
    same(interval(list(range(1000))), (25, 974), "the interval of 0 to 999")
    print("the rule gives the answers it must on 8 made-up cases")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="what", required=True)
    one = sub.add_parser("compare")
    one.add_argument("file")
    one.add_argument("--first"), one.add_argument("--second")
    one.add_argument("--matters", type=float, default=0.25)
    one.add_argument("--seed", type=int, default=SEED)
    one.add_argument("--draws", type=int, default=DRAWS)
    one.set_defaults(go=compare)
    one = sub.add_parser("simulate")
    one.add_argument("--tasks", type=int, required=True), one.add_argument("--tries", type=int, required=True)
    one.add_argument("--matters", type=float, default=0.25)
    one.add_argument("--runs", type=int, default=400), one.add_argument("--draws", type=int, default=1000)
    one.set_defaults(go=simulate)
    one = sub.add_parser("selfcheck")
    one.set_defaults(go=selfcheck)
    args = parser.parse_args()
    args.go(args)


if __name__ == "__main__":
    main()
