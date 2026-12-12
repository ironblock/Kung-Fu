#!/usr/bin/env python3
"""The rule that compares two stances by how often each passed, with the task as the unit.

This file stands alone. It reads one JSON file, and it needs nothing else of the bench, and nothing
but Python 3. `box.py compare` and the bouts' own scripts ask the same function, `passes_rule`.

    python3 rule.py compare FILE [--first STANCE --second STANCE] [--matters 0.25] [--seed N] [--draws N]
    python3 rule.py simulate --katas N --attempts N [--matters 0.25] [--bouts 400] [--draws 1000]
    python3 rule.py selfcheck

FILE holds each stance's attempts, task by task. An attempt is `true` if it passed, and `false` if it did not:

    {"with-note": {"T1": [true, true, false], "T2": [true, true, true]},
     "plain":     {"T1": [false, false, false], "T2": [true, false, true]}}

With two stances in the file, `compare` sets the first against the second. With more, name the two.
`compare` refuses a file where the two stances share one task only: one task drawn again is the same
task, so the interval would have no width, and the rule could never answer "cannot tell".

**The rule.** For each task that both stances hold, take the share of attempts the first stance passed, less the
share the second passed. The answer is the mean of those differences over the tasks. For its interval,
the tasks are drawn again, with replacement, `--draws` times, and the middle 95% of the means is kept.
`--matters` is the size of difference that would matter: fix it before the bout. Then:

- "shown": the mean is as large as the size that matters, and the interval does not hold 0.
- "no difference as large as" that size: the whole interval lies between minus that size and that size.
- "cannot tell": anything else.

**The task is the unit, and an attempt is not.** Attempts at one task rise and fall together, so a test that
counts each attempt as a unit says more than the attempts can carry. The rule sees a task's attempts only as a
share: the same shares from ten times the attempts give the same answer, and `selfcheck` holds it to that.
More attempts do make each task's share steadier, and so the interval narrower, but only down to how much
the true difference changes from task to task. Past that, only more tasks help.
*(Mended 2026-12-06 by Claude Fable 5.2, after a review: this said more tries do not make the interval narrower. They do.
With 15 tasks and both arms at one half, `simulate` says "cannot tell" 54 times in 100 at 3 tries, and
never at 30.)*

**Try the rule before the bout.** `simulate` asks it about made-up students at your number of tasks and
attempts, and prints how often each answer comes. Their pass rates are six pairs fixed in this file: two
where the stances are the same, and four where they differ. (Under six tasks the last two are one pair.) If two stances with the same rates are often told
apart, or two stances far apart are often not, the bout is too small for the rule. Run one stance twice as
well, with nothing changed, and give both rounds to `compare`.

`compare` starts its draws from the seed `box.py compare` starts from. For the first pair that
`box.py compare` asks about in a bout (the stance run twice, where the bout has one) it gives the same
interval. `box.py compare` draws a bout's later pairs from the same stream, so for those an end of the
interval can differ: by 0.02 in runs of 23 tasks, as the camera regrade's `allpairs.py` says, and by
more with fewer tasks.

An attempt that was cut off, or lost, is not left out by this file: decide before the bout whether it is a
failure, and write it as one.
"""
import argparse
import contextlib
import io
import json
import os
import random
import subprocess
import sys

DRAWS = 10000
FEWEST_DRAWS = 1000  # what `simulate` draws. With few draws the interval's ends are coarse: under 40, the low end is the least value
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
    """Print how often each answer comes for made-up students whose pass rates are chosen."""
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
    if not 0 < args.matters <= 1:
        sys.exit("--matters must be more than 0, and no more than 1: it is a difference between two shares")
    if args.draws < FEWEST_DRAWS:
        sys.exit(f"--draws must be {FEWEST_DRAWS} or more")


def arms_of(path):
    try:
        with open(path) as file:
            whole = json.load(file, object_pairs_hook=no_key_twice)
    except (OSError, ValueError, RecursionError) as err:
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
        sys.exit(f"name two of the file's stances with --first and --second: {', '.join(whole)}")
    first, second = whole[first_name], whole[second_name]
    both = sorted(set(first) & set(second))
    if not both:
        sys.exit("the two stances share no task")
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
    uneven = "" if len(counts) == 1 else f" (the tasks have from {counts[0]} to {counts[-1]} attempts; this takes the fewest)"
    print(f"\nThe task is the unit: {len(both)} tasks. To see what the rule can tell at this size{uneven}:"
          f"\n  python3 rule.py simulate --katas {len(both)} --attempts {counts[0]} --matters {args.matters!r}")


def simulate(args):
    sizes(args)
    if args.tasks < 1 or args.tries < 1 or args.runs < 1:
        sys.exit("--katas, --attempts and --bouts must each be 1 or more")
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

    def rounded(result):
        return tuple(round(v, 4) if isinstance(v, float) else v for v in result)

    def arm(passes, tries):
        """A task for each count of passes, each with that many attempts."""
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

    # The ends of the interval, exactly at a line. Two tasks of six pass all against none: the low end is 0,
    # so the interval holds 0, and a mean of a third is not shown.
    same(rounded(ask(arm([3, 3, 0, 0, 0, 0], 3), none)), (0.3333, 0.0, 0.6667, "cannot tell", 2, 0),
         "an interval whose low end is 0")
    # With a half as the size that matters, one task of six gives a high end of exactly a half: not inside it.
    same(rounded(ask(every, dict(every, T1=[False] * 3), 0.5)), (0.1667, 0.0, 0.5, "cannot tell", 1, 0),
         "an interval whose high end is the size that matters")
    # Shown, with a low end between 0 and a quarter: the interval need only stay clear of 0.
    same(rounded(ask(arm([10, 10, 10, 6, 6, 6], 10), arm([5] * 6, 10))), (0.3, 0.1667, 0.4333, "shown: the first passes more", 6, 0),
         "shown, with the low end under a quarter")
    # No difference, with a high end past half of a quarter.
    same(rounded(ask(arm([7, 7, 7, 5, 5, 5], 10), arm([5] * 6, 10))), (0.1, 0.0333, 0.1667, "no difference as large as a quarter", 3, 0),
         "no difference, with the high end near the size")
    # Eight tasks that differ every way, from this file's seed: the mean and both ends, as the draws give them.
    same(rounded(ask(arm([9, 7, 4, 8, 2, 6, 5, 3], 10), arm([5, 6, 5, 3, 4, 1, 5, 2], 10))), (0.1625, -0.0125, 0.3375, "cannot tell", 5, 2),
         "eight tasks that differ, from the seed")
    # With no size given, a quarter: 0.2 on every task is under it.
    same(passes_rule(arm([7] * 6, 10), arm([5] * 6, 10), random.Random(SEED))[3], "no difference as large as a quarter",
         "the size that matters when none is given")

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

    # The interval: the middle 95% of 1,000 values, and of 10,000.
    same(interval(list(range(1000))), (25, 974), "the interval of 0 to 999")
    same(interval(list(range(10000))), (250, 9749), "the interval of 0 to 9,999")

    # The trial on made-up subjects, small: 4 tasks, 2 tries, 0.3 as the size, 40 runs, from the stream `simulate` uses.
    printed = io.StringIO()
    with contextlib.redirect_stdout(printed):
        made_up(4, 2, 0.3, random.Random(1), 1000, 40)
    same(printed.getvalue().split("\n")[1:7], [
        "  both pass every task 9 times in 10: cannot tell 75%; no difference as large as 0.3 25%",
        "  both pass every task half the time: cannot tell 88%; shown 12%",
        "  first 0.9, second 0.6, on every task: cannot tell 90%; shown 10%",
        "  first 0.9, second 0.4, on every task: cannot tell 38%; shown 62%",
        "  first 1.0 and second 0.0 on 1 tasks, both 0.9 on the rest: cannot tell 100%",
        "  first 1.0 and second 0.0 on one task, both 0.9 on the rest: cannot tell 95%; shown 5%",
    ], "the trial on made-up subjects")

    # In Kung Fu, box.py is beside this file, and the runs' scripts ask the rule through it. Some set
    # `box.DRAWS` first, so box must hand its own DRAWS on, with the arms and the size as they were given.
    # Anywhere else there is no such box.py, and no check.
    here = os.path.dirname(os.path.abspath(__file__))
    beside = os.path.join(here, "box.py")
    if os.path.isfile(beside) and "rule.passes_rule(" in open(beside, encoding="utf-8").read():
        sys.path.insert(0, here)
        import box
        first, second = arm([7, 8, 7, 6, 7, 7], 10), arm([5] * 6, 10)  # shown at 0.1, and not at a quarter
        kept, box.DRAWS = box.DRAWS, 70
        stream = Counted(SEED)
        through = box.passes_rule(first, second, stream, 0.1)
        box.DRAWS = kept
        same(stream.asked, 70 * len(first), "box.py hands its own DRAWS on")
        same(through, passes_rule(first, second, random.Random(SEED), 0.1, 70), "box.py hands the arms and the size on")
        same((box.interval(list(range(1000))), box.DRAWS), ((25, 974), DRAWS), "box.py's interval and DRAWS are this file's")
    # The old names of the flags land in the same place as the new, and `--help` shows none of them.
    for old_argv, new_argv in [(["simulate", "--tasks", "5", "--tries", "3", "--runs", "9"],
                                ["simulate", "--katas", "5", "--attempts", "3", "--bouts", "9"]),
                               (["simulate", "--tasks=5", "--tries=3", "--runs=9"],
                                ["simulate", "--katas=5", "--attempts=3", "--bouts=9"])]:
        got, want = (vars(make_parser().parse_args(rename(argv))) for argv in (old_argv, new_argv))
        same(({k: v for k, v in got.items() if k != "go"}, got["tasks"], got["tries"], got["runs"]),
             ({k: v for k, v in want.items() if k != "go"}, 5, 3, 9), f"{' '.join(old_argv)} is {' '.join(new_argv)}")
    same(rename(["simulate", "--katas", "--", "--tasks"]), ["simulate", "--katas", "--", "--tasks"], "nothing after -- is mapped")
    # Run as the notes run it: this fails when `main` leaves out its call of `rename`.
    ran = [subprocess.run([sys.executable, os.path.abspath(__file__)] + argv, capture_output=True, text=True)
           for argv in (["simulate", "--tasks", "0", "--tries", "3", "--runs", "5"],
                        ["simulate", "--katas", "0", "--attempts", "3", "--bouts", "5"])]
    same([(one.returncode, one.stdout + one.stderr) for one in ran[:1]], [(one.returncode, one.stdout + one.stderr) for one in ran[1:]],
         "rule.py, run with the old flags, does what it does with the new")
    same("must each be 1 or more" in ran[0].stderr, True, "rule.py, run with the old flags, reaches its own check")
    for name, one in [("", make_parser())] + list(make_parser()._subparsers._group_actions[0].choices.items()):
        shown = [word for word in ("--tasks", "--tries", "--runs") if word in one.format_help()]
        same(shown, [], f"`rule.py {name} --help` shows no old name")
    print(f"the rule does what it must in {len(checked)} checks on made-up arms")


def make_parser():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="what", required=True)
    one = sub.add_parser("compare")
    one.add_argument("file")
    one.add_argument("--first", metavar="STANCE"), one.add_argument("--second", metavar="STANCE")
    one.add_argument("--matters", type=float, default=0.25)
    one.add_argument("--seed", type=int, default=SEED)
    one.add_argument("--draws", type=int, default=DRAWS)
    one.set_defaults(go=compare)
    one = sub.add_parser("simulate")
    one.add_argument("--katas", dest="tasks", metavar="KATAS", type=int, required=True), one.add_argument("--attempts", dest="tries", metavar="ATTEMPTS", type=int, required=True)
    one.add_argument("--matters", type=float, default=0.25)
    one.add_argument("--bouts", dest="runs", metavar="BOUTS", type=int, default=400), one.add_argument("--draws", type=int, default=FEWEST_DRAWS)
    one.set_defaults(go=simulate)
    one = sub.add_parser("selfcheck")
    one.set_defaults(go=selfcheck)
    return parser


# The old names of some flags still work, and `--help` does not show them. This file stands alone, so it holds its
# own copy of what bench/oldflags.py does: a whole argument that is an old flag, or starts with `OLD=`, is mapped,
# and nothing after a bare `--`.
OLD_FLAGS = {"--tasks": "--katas", "--tries": "--attempts", "--runs": "--bouts"}


def rename(argv):
    out = []
    for i, arg in enumerate(argv):
        if arg == "--":
            return out + list(argv[i:])
        flag, equals, value = arg.partition("=")
        out.append(OLD_FLAGS[flag] + equals + value if flag in OLD_FLAGS else arg)
    return out


def main():
    args = make_parser().parse_args(rename(sys.argv[1:]))
    args.go(args)


if __name__ == "__main__":
    main()
