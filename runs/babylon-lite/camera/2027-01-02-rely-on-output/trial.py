#!/usr/bin/env python3
"""The script of this trial. README.md beside it holds the plan.

It runs the script of 2027-01-02-how-to-look with two of its stances. `output` gains the words of `claims`.
The claims, the rows, the app, the limits on the students and the price are as they were. No last question is put.

    trial.py setup --library APP        write the requests; APP is a directory whose node_modules holds the library
    trial.py simulate | selfcheck | tally | compare
    trial.py launch   --work W --modules M --hide DIR --group 1 --stop DOLLARS   nothing starts past that total
    trial.py grade    --pristine LIB --modules M
    trial.py where    where the price went, from streams.jsonl
"""
import importlib.util, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("how_to_look", os.path.join(HERE, "..", "2027-01-02-how-to-look", "trial.py"))
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)
T, LAST_TRIAL = H.T, H.T.TRIES

EACH = 4  # attempts for each task and stance
T.TRIES = os.path.join(HERE, "tries")
T.SEED = 20270103
RELY = " Rely on what they printed, and do not check it against the library again. "
OLD = dict(H.TELLS)
H.TELLS = {"claims": OLD["claims"], "output": OLD["output"].replace(" Under each is what it printed. ", " Under each is what it printed." + RELY)}
T.STANCES = {s: ("haiku", "medium", EACH, None) for s in H.TELLS}
T.PAIRS = [("output", "claims")]
H.OUTSIDE = 0.025  # one pair decides, so a 95% interval


def plan():
    """One group. The same attempt of both stances is launched together, in a drawn order, so that a slow hour falls on both."""
    rng = random.Random(T.SEED)
    some = [(t, n) for t in T.TASKS for n in range(1, EACH + 1)]
    rng.shuffle(some)
    return [(1, (s, t, n)) for t, n in some for s in rng.sample(list(T.STANCES), len(T.STANCES))]


def compare(args):
    got = T.kept_tries()
    gone = [f"{s}/{t}" for s in T.STANCES for t in T.TASKS if t not in got.get(s, {})]
    if gone:
        sys.exit("the rule gives no answer: no graded attempt in " + ", ".join(gone))
    H.compare(args)
    new, tries = T.kept_tries(), T.TRIES
    T.TRIES = LAST_TRIAL
    old = T.kept_tries()
    T.TRIES = tries
    print("\nbeside the last trial's attempts, which were not made side by side with these: described, and decides nothing")
    for stance in T.STANCES:
        a, b = ({t: [r["price"] for r in rs] for t, rs in got[stance].items()} for got in (new, old))
        ratio, low, high = H.cost_rule(a, b, random.Random(T.SEED))[:3]
        print(f"  {stance} now against {stance} then: {ratio:.2f} ({low:.2f} to {high:.2f})")


def where(_):
    """The last trial's, on this folder's streams. The rows that it reads are still the last trial's."""
    there, H.HERE = H.HERE, HERE
    try:
        first_where(_)
    finally:
        H.HERE = there


def simulate(_):
    """Made-up students, with the spread of the last trial's `output` and `claims`."""
    rng = random.Random(1)
    print(f"13 tasks, {EACH} attempts against {EACH}; 300 made-up trials each")
    for true in (1.46, 1.25, 1.1, 1, 0.9, 0.8):
        count = {}
        for _ in range(300):
            base = {t: rng.lognormvariate(11, 0.35) for t in T.TASKS}
            shift = {t: true * rng.lognormvariate(0, 0.25) for t in T.TASKS}
            a, b = ({t: [base[t] * (shift[t] if first else 1) * rng.lognormvariate(0, 0.24) for _ in range(EACH)] for t in T.TASKS}
                    for first in (True, False))
            answer = H.cost_rule(a, b, rng, draws=400)[3]
            count[answer] = count.get(answer, 0) + 1
        print(f"  true ratio {true}: " + "; ".join(f"{k} {round(v / 3)}%" for k, v in sorted(count.items(), key=lambda kv: -kv[1])))


def selfcheck(_):
    every = plan()
    assert len(every) == len({x for _, x in every}) == 104
    assert all({x[0] for _, x in every[i:i + 2]} == set(T.STANCES) and every[i][1][1:] == every[i + 1][1][1:] for i in range(0, 104, 2))
    assert H.TELLS["output"].replace(RELY, " ") == OLD["output"] and " Rely on them, and do not check them " in H.TELLS["claims"]
    for task in T.TASKS:
        kept = {s: T.text(os.path.join(T.TRIES, s, task, "1", "request.md")) for s in T.STANCES}
        then = {s: T.text(os.path.join(LAST_TRIAL, s, task, "1", "request.md")) for s in T.STANCES}
        assert kept["claims"] == then["claims"] == H.request("claims", task, None)
        assert kept["output"].count(RELY) == 1 and kept["output"].replace(RELY, " ") == then["output"]
        for s in T.STANCES:
            assert all(kept[s] == T.text(os.path.join(T.TRIES, s, task, str(n), "request.md")) for n in range(1, EACH + 1))
    print("selfcheck: ok")


first_where = H.where
H.plan, H.where = plan, where

T.__doc__ = __doc__
T.plan, T.simulate, T.selfcheck, T.command, T.store, T.compare = plan, simulate, selfcheck, H.first_command, H.first_store, compare

if __name__ == "__main__":
    H.main()
