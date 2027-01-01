#!/usr/bin/env python3
"""The script of the trial of 2027-01-01. README.md beside it holds the plan.

It runs the script of 2026-12-31-cost-trial with other stances, another order and another request for `rely`.
The app, the picked notes, the limits on the students, the price and the rule are that script's, unchanged.

    trial.py setup | simulate | selfcheck | tally | compare
    trial.py launch --work W --modules M --hide DIR --group 1|2
    trial.py grade  --pristine LIB --modules M
"""
import importlib.util, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cost_trial", os.path.join(HERE, "..", "2026-12-31-cost-trial", "trial.py"))
T = importlib.util.module_from_spec(spec)
spec.loader.exec_module(T)

T.TRIES = os.path.join(HERE, "tries")
T.SEED = 20270101
T.STANCES = {
    "none": ("haiku", "medium", 2, None),
    "picked": ("haiku", "medium", 2, "picked"),
    "rely": ("haiku", "medium", 2, "picked"),
}
RELY = (" Rely on them, and do not check them against the library again. Look in the library only for what they do "
        "not say.")
T.PAIRS = [("rely", "none"), ("rely", "picked"), ("picked", "none")]
NOT_COUNTED = ("C4",)  # for passing: its check asks for more than its request says


def plan():
    """Group 1 is the first attempt at each task in each stance, and group 2 is the second. Each is shuffled."""
    out = []
    for n in (1, 2):
        group = [(s, t, n) for s in T.STANCES for t in T.TASKS]
        random.Random(T.SEED + n).shuffle(group)
        out += [(n, x) for x in group]
    return out


def request(stance, task):
    form = T.text(os.path.join(T.HERE, "request.md"))
    guide = T.GUIDE + (RELY if stance == "rely" else "")
    form = form.replace("@GUIDE@", guide) if T.STANCES[stance][3] else form.replace("@GUIDE@\n\n", "")
    return form.replace("@ASK@", T.text(os.path.join(T.SET, "tasks", task, "ask.md")).strip())


def setup(_):
    for group, (stance, task, n) in plan():
        model, effort, _, holds = T.STANCES[stance]
        kept = os.path.join(T.TRIES, stance, task, str(n))
        if os.path.exists(kept):
            sys.exit(f"{kept} is there already")
        T.write(os.path.join(kept, "request.md"), request(stance, task))  # @BOX@ is filled in at launch
        source = T.note_file(holds, task)
        T.write_json(os.path.join(kept, "setup.json"), {
            "stance": stance, "task": task, "n": n, "group": group, "model": model, "effort": effort,
            "notes": os.path.relpath(source, HERE) if source else None,
            "notes sha256": T.bench_box.sha256(source) if source else None, "did not run": []})
    print(len(plan()), "attempts set up")


first_compare = T.compare


def compare(args):
    first_compare(args)
    got = T.kept_tries()
    print(f"passing, without {', '.join(NOT_COUNTED)}: this is the plan's answer on passing")
    for x, y in T.PAIRS:
        of = [{t: [r["passed"] for r in rs] for t, rs in got[s].items() if t not in NOT_COUNTED} for s in (x, y)]
        found = T.bench_rule.passes_rule(*of, random.Random(T.SEED))
        print(f"  {x} against {y}: {found[0]:+.2f} ({found[1]:+.2f} to {found[2]:+.2f}): {found[3]}")
    print("\nlibrary files named")
    for x, y in T.PAIRS:
        of = [{t: [r["hunted"]["library files named"] for r in rs] for t, rs in got[s].items()} for s in (x, y)]
        print(f"  {x} against {y}: {{:.2f}} ({{:.2f}} to {{:.2f}})".format(*T.cost_rule(*of, random.Random(T.SEED))[:3]))


def simulate(_):
    """Made-up students. 0.19 within a task, as the last trial showed, and 0.15 between tasks in what a stance saves."""
    rng = random.Random(1)
    print("14 tasks, 2 attempts against 2, 300 made-up trials each")
    for true in (1.25, 1, 0.9, 0.8, 0.7, 0.6):
        count = {}
        for _ in range(300):
            base = {t: rng.lognormvariate(11, 0.35) for t in T.TASKS}
            shift = {t: true * rng.lognormvariate(0, 0.15) for t in T.TASKS}
            a = {t: [base[t] * shift[t] * rng.lognormvariate(0, 0.19) for _ in range(2)] for t in T.TASKS}
            b = {t: [base[t] * rng.lognormvariate(0, 0.19) for _ in range(2)] for t in T.TASKS}
            answer = T.cost_rule(a, b, rng, draws=400)[3]
            count[answer] = count.get(answer, 0) + 1
        print(f"  true ratio {true}: " + "; ".join(f"{k} {round(v / 3)}%" for k, v in sorted(count.items(), key=lambda kv: -kv[1])))


def selfcheck(_):
    every = plan()
    assert len(every) == len({x for _, x in every}) == 84 and sum(g == 1 for g, _ in every) == 42
    for task in T.TASKS:
        none, picked, rely = (request(s, task) for s in ("none", "picked", "rely"))
        assert rely.replace(RELY, "") == picked and rely != picked
        assert picked.replace(T.GUIDE + "\n\n", "") == none
        old = os.path.join(T.HERE, "tries")
        assert picked == T.text(os.path.join(old, "picked", task, "1", "request.md"))
        assert none == T.text(os.path.join(old, "package-a", task, "1", "request.md"))
    print("selfcheck: ok")


T.__doc__ = __doc__
T.plan, T.setup, T.compare, T.simulate, T.selfcheck = plan, setup, compare, simulate, selfcheck

if __name__ == "__main__":
    T.main()
