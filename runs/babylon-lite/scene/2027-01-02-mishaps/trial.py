#!/usr/bin/env python3
"""The script of the trial of 2027-01-02-mishaps. README.md beside it holds the plan.

It runs the script of camera/2026-12-31-cost-trial on another set. The limits on the students are that script's.

    trial.py setup                                      write tries/<stance>/<task>/<n>/{request.md,setup.json}
    trial.py models                                     ask each model one word, and print which model answered
    trial.py probe  --work W --modules M --hide DIR     one Haiku student tries the limits; no kata is in it
    trial.py launch --work W --modules M --hide DIR --group 1|2 --stop DOLLARS [--stance haiku|opus]
    trial.py grade  --modules M
    trial.py tally [--strict] | selfcheck

W is a directory outside the repository. M is the node_modules of runner/package.json. DIR is what no student may read.
"""
import argparse, collections, concurrent.futures, glob, importlib.util, json, os, random, subprocess, sys, tempfile, threading

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cost_trial", os.path.join(HERE, "..", "..", "camera", "2026-12-31-cost-trial", "trial.py"))
T = importlib.util.module_from_spec(spec)
spec.loader.exec_module(T)

T.HERE = HERE  # its app/ and request.md are read from here
T.TRIES = os.path.join(HERE, "tries")
T.SET = os.path.join(T.ROOT, "discs", "babylon-lite", "scene", "1.48", "drills", "mishaps")
T.TASKS = ["X1", "X2", "X3", "X4", "X5"]
T.STANCES = {"haiku": ("haiku", "medium", 4, None), "opus": ("opus", "high", 2, None)}
T.SEED = 20270102
HOLD = {"haiku": 0.25, "opus": 2.0}  # dollars set aside for an attempt while it runs, and counted if it ends without a cost


def plan():
    """Group 1 is the first attempt of each stance at each task. Group 2 is the rest, shuffled by a fixed seed."""
    first = [(s, t, 1) for s in T.STANCES for t in T.TASKS]
    rest = [(s, t, n) for s, (_, _, k, _) in T.STANCES.items() for t in T.TASKS for n in range(2, k + 1)]
    random.Random(T.SEED).shuffle(rest)
    return [(1, x) for x in first] + [(2, x) for x in rest]


T.plan = plan


def cost_of(path, hold):
    """What a stream says it cost. A stream with no result counts as the whole amount that was set aside."""
    costs = [e.get("total_cost_usd") or 0 for e in T.bench_box.events(path) if e.get("type") == "result"]
    return max(costs) if costs else hold


class Purse:
    """No attempt starts unless what is spent, what runs, and its own share stay within the stop."""

    def __init__(self, stop, spent):
        self.stop, self.spent, self.held, self.change = stop, spent, 0, threading.Condition()

    def take(self, hold):
        with self.change:
            while self.spent + self.held + hold > self.stop and self.held:
                self.change.wait()
            if self.spent + hold > self.stop:
                return False
            self.held += hold
            return True

    def give(self, hold, cost):
        with self.change:
            self.held -= hold
            self.spent += cost
            self.change.notify_all()


def launch(args):
    os.makedirs(os.path.join(args.work, "boxes"), exist_ok=True)
    def raws(x):
        return set(glob.glob(os.path.join(args.work, "raw", x[0], x[1], f"{x[2]}-*.jsonl")))
    purse = Purse(args.stop, sum(cost_of(r, HOLD[x[0]]) for _, x in plan() for r in raws(x)))
    todo = [x for g, x in plan() if g == args.group and args.stance in (None, x[0]) and not os.path.exists(os.path.join(T.TRIES, *map(str, x), "record.json"))]
    print(len(todo), f"to run; ${purse.spent:.2f} spent before", flush=True)

    def one(x):
        hold = HOLD[x[0]]
        if not purse.take(hold):
            print("not started, at the stop:", *x, flush=True)
            return
        before, cost = raws(x), 0
        try:
            T.run_one(args, *x)
        finally:
            cost = sum(cost_of(r, hold) for r in raws(x) - before)
            purse.give(hold, cost)
    with concurrent.futures.ThreadPoolExecutor(args.at_once) as pool:
        list(pool.map(one, todo))
    print(f"spent in all ${purse.spent:.2f} of ${args.stop:.2f}")


def models(_):
    """Which model each name stands for on this machine. It is printed for the person who runs this, and not kept."""
    with tempfile.TemporaryDirectory() as empty:
        for name in ("haiku", "opus"):
            out = subprocess.run(["claude", "-p", "Say yes.", "--model", name, "--tools", "", "--setting-sources", "", "--strict-mcp-config",
                                  "--output-format", "json", "--no-session-persistence"], cwd=empty, env=T.clean_env(),
                                 stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=120, check=True).stdout
            said = json.loads(out)
            print(name, sorted(said.get("modelUsage", {})), f"${said.get('total_cost_usd')}")


def grade(args):
    modules = os.path.abspath(args.modules)

    def one(path):
        kept = os.path.dirname(path)
        if os.path.exists(os.path.join(kept, "grade.json")) and not args.again:
            return
        result, _ = T.bench_box.grade_one(T.SET, kept, path.split(os.sep)[-3], modules, modules, "none")
        print("passed" if result["passed"] else "FAILED", os.path.relpath(kept, T.TRIES), flush=True)
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(one, sorted(glob.glob(os.path.join(T.TRIES, "*", "*", "*", "record.json")))))


def tally(args):
    """Right answers by stance and task, whose each failure is, and the dollars."""
    got, unsorted_, dollars = T.kept_tries(), [], 0
    for stance in T.STANCES:
        for task in T.TASKS:
            tries = got.get(stance, {}).get(task, [])
            whose = collections.Counter(r["whose"] for r in tries if not r["passed"])
            unsorted_ += [f"{stance}/{task}/{r['n']}" for r in tries if not r["passed"] and not r["whose"]]
            dollars += sum(r["dollars"] for r in tries)
            print(f"{stance:6} {task}  right {sum(r['passed'] for r in tries)} of {len(tries)}",
                  "  " + "; ".join(f"{n} {w}" for w, n in whose.items()) if whose else "")
    print(f"${dollars:.2f} for the kept attempts; failures not sorted:", ", ".join(unsorted_) or "none")
    if args.strict and unsorted_:
        sys.exit(1)


def selfcheck(_):
    every = [x for _, x in plan()]
    assert len(every) == len(set(every)) == 30 and sum(s == "opus" for s, _, _ in every) == 10
    assert sum(g == 1 for g, _ in plan()) == 10
    for stance, task, n in every:
        words = T.text(os.path.join(T.TRIES, stance, task, str(n), "request.md"))
        ask = T.text(os.path.join(T.SET, "tasks", task, "ask.md")).strip()
        assert ask in words and words.count("@BOX@") == 3 and "@ASK@" not in words, (stance, task, n)
    for name in ("package.json", "tsconfig.json", "vitest.config.ts"):
        assert T.text(os.path.join(HERE, "app", name)) == T.text(os.path.join(T.SET, "app", name)), name
    purse = Purse(5, 2)
    assert purse.take(2) and purse.held == 2
    purse.give(2, 2.5)
    assert purse.spent == 4.5 and not purse.take(2) and purse.take(0.25)
    with tempfile.TemporaryDirectory() as made:
        raw = os.path.join(made, "1-0.jsonl")
        T.write(raw, json.dumps({"type": "result", "total_cost_usd": 0.5}) + "\n")
        assert cost_of(raw, 2) == 0.5
        T.write(raw, json.dumps({"type": "system"}) + "\n")
        assert cost_of(raw, 2) == 2
    print("selfcheck: ok")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    subs = parser.add_subparsers(dest="what", required=True)
    for f in (T.setup, models, selfcheck):
        subs.add_parser(f.__name__).set_defaults(run=f)
    for f in (T.probe, launch):
        one = subs.add_parser(f.__name__)
        for name in ("--work", "--modules", "--hide"):
            one.add_argument(name, required=True)
        one.add_argument("--timeout", type=int, default=1800)
        if f is launch:
            one.add_argument("--group", type=int, required=True, choices=(1, 2)), one.add_argument("--stop", type=float, required=True)
            one.add_argument("--at-once", type=int, default=4), one.add_argument("--stance", choices=tuple(T.STANCES))
        one.set_defaults(run=f)
    one = subs.add_parser("grade")
    one.add_argument("--modules", required=True), one.add_argument("--again", action="store_true"), one.set_defaults(run=grade)
    one = subs.add_parser("tally")
    one.add_argument("--strict", action="store_true"), one.set_defaults(run=tally)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
