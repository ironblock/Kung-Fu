#!/usr/bin/env python3
"""The rule that compares two arms by how often each passed, with the task as the unit.

This file stands alone. It reads one JSON file, and it needs nothing else of the bench, and nothing
but Python 3. `box.py compare` and the runs' own scripts ask the same function, `passes_rule`.

    python3 rule.py compare FILE [--first ARM --second ARM] [--matters 0.25] [--seed N] [--draws N]
    python3 rule.py simulate --tasks N --tries N [--matters 0.25] [--runs 400] [--draws 1000]
    python3 rule.py selfcheck

FILE holds each arm's tries, task by task. A try is `true` if it passed, and `false` if it did not:

    {"with-note": {"T1": [true, true, false], "T2": [true, true, true]},
     "plain":     {"T1": [false, false, false], "T2": [true, false, true]}}

With two arms in the file, `compare` sets the first against the second. With more, name the two.
`compare` refuses a file where the two arms share one task only: one task drawn again is the same
task, so the interval would have no width, and the rule could never answer "cannot tell".

**The rule.** For each task that both arms hold, take the share of tries the first arm passed, less the
share the second passed. The answer is the mean of those differences over the tasks. For its interval,
the tasks are drawn again, with replacement, `--draws` times, and the middle 95% of the means is kept.
`--matters` is the size of difference that would matter: fix it before the run. Then:

- "shown": the mean is as large as the size that matters, and the interval does not hold 0.
- "no difference as large as" that size: the whole interval lies inside it, on both sides of 0.
- "cannot tell": anything else.

**The task is the unit, and a try is not.** Tries at one task rise and fall together, so a test that
counts each try as a unit says more than the tries can carry. The rule sees a task's tries only as a
share: the same shares from ten times the tries give the same answer, and `selfcheck` holds it to that.
More tries do make each task's share steadier, and so the interval narrower, but only down to how much
the true difference changes from task to task. Past that, only more tasks help.
*(Mended 2026-12-06, after a review: this said more tries do not make the interval narrower. They do.
With 15 tasks and both arms at one half, `simulate` says "cannot tell" 54 times in 100 at 3 tries, and
never at 30.)*

**Try the rule before the run.** `simulate` asks it about made-up subjects at your number of tasks and
tries, and prints how often each answer comes. Their pass rates are six pairs fixed in this file: two
where the arms are the same, and four where they differ. If two arms with the same rates are often told
apart, or two arms far apart are often not, the run is too small for the rule. Run one arm twice as
well, with nothing changed, and give both rounds to `compare`.

`compare` starts its draws from the seed `box.py compare` starts from. For the first pair of a run it
gives the same interval. `box.py compare` draws a run's later pairs from the same stream, so for those
an end of the interval can differ by 0.02, as the camera regrade's `allpairs.py` says.

A try that was cut off, or lost, is not left out by this file: decide before the run whether it is a
failure, and write it as one.
"""
import argparse
import json
import os
import random
import sys

DRAWS = 10000
FEWEST_DRAWS = 1000  # what `simulate` draws; with under 40 the interval's ends are not where they should be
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

def no_key_twice(pairs):
    names = [name for name, _ in pairs]
    twice = sorted({name for name in names if names.count(name) > 1})
    if twice:
        sys.exit(f"the file names {', '.join(twice)} twice in one place; JSON would keep the last and drop the rest")
    return dict(pairs)


def sizes(args):
    if not args.matters > 0:
        sys.exit("--matters must be more than 0")
    if args.draws < FEWEST_DRAWS:
        sys.exit(f"--draws must be {FEWEST_DRAWS} or more")


def arms_of(path):
    try:
        with open(path) as file:
            whole = json.load(file, object_pairs_hook=no_key_twice)
    except (OSError, ValueError) as err:
        sys.exit(f"{path}: cannot be read as JSON: {err}")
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
    sizes(args)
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
    if len(both) == 1:
        sys.exit(f"the two arms share one task only, {both[0]}: the rule draws tasks, and one task gives no interval")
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
    counts = sorted({len(arm[t]) for arm in (first, second) for t in both})
    uneven = "" if len(counts) == 1 else f" (the tasks have from {counts[0]} to {counts[-1]} tries; this takes the fewest)"
    print(f"\nThe task is the unit: {len(both)} tasks. To see what the rule can tell at this size{uneven}:"
          f"\n  python3 rule.py simulate --tasks {len(both)} --tries {counts[0]} --matters {args.matters:g}")


def simulate(args):
    sizes(args)
    if args.tasks < 1 or args.tries < 1 or args.runs < 1:
        sys.exit("--tasks, --tries and --runs must each be 1 or more")
    made_up(args.tasks, args.tries, args.matters, random.Random(1), args.draws, args.runs)


class Counted(random.Random):
    """A stream that counts how many times the rule drew a task."""
    asked = 0

    def randrange(self, *args, **kwargs):
        self.asked += 1
        return super().randrange(*args, **kwargs)


def selfcheck(args):
    checked = []

    def ask(first, second, matters=0.25):
        return passes_rule(first, second, random.Random(SEED), matters)

    def same(got, want, what):
        if got != want:
            sys.exit(f"selfcheck: {what}: got {got!r}, expected {want!r}")
        checked.append(what)

    def arm(passes, tries):
        """A task for each count of passes, each with that many tries."""
        return {f"T{i}": [True] * p + [False] * (tries - p) for i, p in enumerate(passes, 1)}

    tasks = [f"T{i}" for i in range(1, 7)]
    every, none = arm([3] * 6, 3), arm([0] * 6, 3)
    same(ask(every, none)[3], "shown: the first passes more", "an arm that passes all against one that passes none")
    same(ask(none, every)[3], "shown: the first passes less", "the same two, the other way round")
    same(ask(every, every)[:4], (0.0, 0.0, 0.0, "no difference as large as a quarter"), "an arm against itself")
    same(ask(every, every, 0.1)[3], "no difference as large as 0.1", "the size that matters, in the answer's words")

    # "Shown" needs both of its conditions, and so does "no difference".
    # A difference of exactly a quarter on every task: as large as the size that matters, so shown.
    same(ask(arm([2] * 6, 4), arm([1] * 6, 4))[:4], (0.25, 0.25, 0.25, "shown: the first passes more"),
         "a difference of exactly a quarter on every task")
    # 0.1 on every task: the interval does not hold 0, and the mean is under a quarter. Not shown.
    same(ask(arm([6] * 6, 10), arm([5] * 6, 10))[3], "no difference as large as a quarter", "a tenth on every task")
    # 0.1 on three tasks and nothing on three: an interval with some width, all inside a quarter.
    mean, low, high, answer, up, down = ask(arm([6, 6, 6, 5, 5, 5], 10), arm([5] * 6, 10))
    same((low < high, -0.25 < low, high < 0.25, answer), (True, True, True, "no difference as large as a quarter"),
         "a tenth on half the tasks")
    # A mean of a third, from three tasks one way, one the other and two the same: the interval holds 0.
    split_a, split_b = arm([3, 3, 3, 0, 3, 3], 3), arm([0, 0, 0, 3, 3, 3], 3)
    mean, low, high, answer, up, down = ask(split_a, split_b)
    same((round(mean, 4), low < 0, up, down, answer), (0.3333, True, 3, 1, "cannot tell"), "a third, with a task the other way")

    # One task of six carries the whole difference. The mean is 1/6, under a quarter, and the draws can
    # hold that task twice or more, so the interval reaches past a quarter: the rule cannot tell.
    one = dict(every, T1=[False] * 3)
    mean, low, high, answer, up, down = ask(every, one)
    same((round(mean, 4), up, down, answer), (0.1667, 1, 0, "cannot tell"), "one task of six carries it all")
    # The other way round, the interval reaches under minus a quarter, and its top is under a quarter.
    same(ask(one, every)[3], "cannot tell", "one task of six carries it all, the other way round")

    # A try is not the unit: ten times the tries at the same shares gives the same mean and the same interval.
    few_a, few_b = arm([2] * 6, 3), arm([1, 1, 1, 2, 2, 2], 3)
    many_a = {t: tries * 10 for t, tries in few_a.items()}
    many_b = {t: tries * 10 for t, tries in few_b.items()}
    same(ask(many_a, many_b), ask(few_a, few_b), "ten times the tries at the same shares")

    # Each arm's share is of its own tries: 2 of 2 against 2 of 4 is a half.
    same(ask(arm([2] * 6, 2), arm([2] * 6, 4))[:4], (0.5, 0.5, 0.5, "shown: the first passes more"),
         "arms with different numbers of tries")

    # A task that only one arm holds is left out.
    same(ask(dict(every, T9=[True]), none), ask(every, none), "a task that only one arm holds")

    # The draws: as many as asked for, each of as many tasks as the arms share. With none asked for, DRAWS.
    stream = Counted(SEED)
    passes_rule(every, one, stream, 0.25, 50)
    same(stream.asked, 50 * len(tasks), "50 draws of six tasks")
    stream = Counted(SEED)
    passes_rule(every, one, stream)
    same(stream.asked, 10000 * len(tasks), "the draws when none are asked for")

    # The interval: the middle 95% of 1,000 values.
    same(interval(list(range(1000))), (25, 974), "the interval of 0 to 999")

    # In Kung Fu, box.py is beside this file, and the runs' scripts ask the rule through it. Some set
    # `box.DRAWS` first, so box must hand its own DRAWS on. Anywhere else there is no box.py, and no check.
    here = os.path.dirname(os.path.abspath(__file__))
    if os.path.isfile(os.path.join(here, "box.py")):
        sys.path.insert(0, here)
        import box
        kept, box.DRAWS = box.DRAWS, 70
        stream = Counted(SEED)
        box.passes_rule(every, one, stream)
        box.DRAWS = kept
        same(stream.asked, 70 * len(tasks), "box.py hands its own DRAWS on")
    print(f"the rule does what it must in {len(checked)} checks on made-up arms")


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
