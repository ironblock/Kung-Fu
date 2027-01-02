#!/usr/bin/env python3
"""The script of the trial of 2027-01-02. README.md beside it holds the plan.

It runs the script of 2026-12-31-cost-trial with other stances, and each request holds what its stance is given.
The app, the limits on the students and the price are that script's, unchanged.

    trial.py setup --library APP        write the requests; APP is a directory whose node_modules holds the library
    trial.py simulate | selfcheck | tally | compare
    trial.py practice --work W --modules M --hide DIR            one student runs every row's command; no kata is in it
    trial.py launch   --work W --modules M --hide DIR --group 1|2
    trial.py grade    --pristine LIB --modules M
    trial.py rows     which attempts ran the commands they were given, and when
"""
import glob, importlib.util, json, os, random, re, subprocess, sys, tempfile, tomllib, uuid

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cost_trial", os.path.join(HERE, "..", "2026-12-31-cost-trial", "trial.py"))
T = importlib.util.module_from_spec(spec)
spec.loader.exec_module(T)

T.TRIES = os.path.join(HERE, "tries")
T.SEED = 20270102
T.TASKS = ["A1", "A3", "B1", "B2", "B4", "B5", "F1", "F2", "G2", "G3", "I1", "K1", "P1"]  # C4 is left out: its check is faulty
TWICE = ("P1", "I1")  # four attempts a stance, for the two tasks whose note is the whole answer
LIMIT = "Look in the library only for what you still need."
TELLS = {
    "none": None,
    "limit": LIMIT,
    "claims": ("These notes say how the library's camera code behaves. They were written from the source code of this exact "
               "release, and each was checked against it. Rely on them, and do not check them against the library again. " + LIMIT),
    "commands": ("These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what "
                 "kind of thing it prints. Run the ones that you need. " + LIMIT),
    "output": ("These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. "
               + LIMIT),
}
TELLS["names"] = TELLS["commands"]
T.STANCES = {s: ("haiku", "medium", 2, None) for s in TELLS}  # what a stance holds is in its request, and not in a file
T.PAIRS = [("commands", "none"), ("output", "claims"), ("claims", "limit"), ("names", "commands"), ("limit", "none")]
OUTSIDE = 0.005  # of the drawn ratios, left out at each end: five pairs, so a 99% interval and not a 95% one
LAST = ("One last question, and no more work. Answer in words, without a tool. Which things did you look up in the library although "
        "this request had told you them, or although you thought that you knew them already? For each, what did you expect, and what "
        "did you find? If there was none, say so.")


def plan():
    """Group 1 holds the odd attempts, and group 2 the even ones. Each is shuffled."""
    out = []
    for group in (1, 2):
        some = [(s, t, n) for s in T.STANCES for t in T.TASKS for n in ((group, group + 2) if t in TWICE else (group,))]
        random.Random(T.SEED + group).shuffle(some)
        out += [(group, x) for x in some]
    return out


def toml_of(stance, task):
    parts = ["rows"] + (["names"] if stance == "names" else [])
    return "\n".join(T.text(os.path.join(HERE, p, task + ".toml")) for p in parts)


def printed(run, app):
    """What a row's command prints in the app's directory. A command that fails or prints nothing stops the script."""
    got = subprocess.run(run, shell=True, cwd=app, capture_output=True, text=True, timeout=60)
    if got.returncode or got.stderr or not got.stdout.strip():
        sys.exit(f"this row does not run as it should: {run}\n{got.stderr}")
    return got.stdout


def given(stance, task, app):
    if stance == "claims":
        return "\n\n" + T.text(os.path.join(HERE, "claims", task + ".md")).strip()
    if stance in ("commands", "names"):
        return "\n\n```toml\n" + toml_of(stance, task).strip() + "\n```"
    if stance == "output":
        rows = tomllib.loads(toml_of(stance, task))["row"]
        return "".join(f"\n\n{r['name']}: {r['shows']}\n\n```\n$ {r['run']}\n{printed(r['run'], app).rstrip()}\n```" for r in rows)
    return ""


def request(stance, task, app):
    form = T.text(os.path.join(T.HERE, "request.md"))
    form = form.replace("@GUIDE@\n\n", "") if TELLS[stance] is None else form.replace("@GUIDE@", TELLS[stance] + given(stance, task, app))
    return form.replace("@ASK@", T.text(os.path.join(T.SET, "tasks", task, "ask.md")).strip())


def setup(args):
    for group, (stance, task, n) in plan():
        model, effort, _, _ = T.STANCES[stance]
        kept = os.path.join(T.TRIES, stance, task, str(n))
        if os.path.exists(kept):
            sys.exit(f"{kept} is there already")
        T.write(os.path.join(kept, "request.md"), request(stance, task, args.library))  # @BOX@ is filled in at launch
        T.write_json(os.path.join(kept, "setup.json"), {"stance": stance, "task": task, "n": n, "group": group, "model": model,
                                                        "effort": effort, "notes": None, "notes sha256": None, "did not run": []})
    print(len(plan()), "attempts set up")


# ---------------------------------------------------------------------------------------------- launch

first_command, first_make_box, first_store = T.command, T.make_box, T.store
WORK = {}  # box -> the command that launched its student


def command(words, model, effort, box, hide):
    """The first trial's command, but the session is kept until the last question is answered."""
    out = [x for x in first_command(words, model, effort, box, hide) if x != "--no-session-persistence"]
    WORK[box] = out
    return out


def make_box(box, modules, task, source):
    """Before a student of `output` starts, its commands run on its own copy. They must print what its request says."""
    first_make_box(box, modules, task, source)
    if task:
        if request("output", task, os.path.join(box, "app")) != T.text(os.path.join(T.TRIES, "output", task, "1", "request.md")):
            sys.exit(f"{task}: a command printed something else on this machine")


def forget(session):
    for path in glob.glob(os.path.join(os.path.expanduser("~"), ".claude", "projects", "*", session + "*")):
        T.shutil.rmtree(path) if os.path.isdir(path) else os.remove(path)
        if not os.listdir(os.path.dirname(path)):
            os.rmdir(os.path.dirname(path))


def ask(raw, box):
    """Put the last question to the student that has just ended. Its tokens are not in the attempt's price."""
    session = next((e.get("session_id") for e in T.bench_box.events(raw) if e.get("session_id")), None)
    if not session or str(uuid.UUID(session)) != session:
        return None
    again = list(WORK[box])
    again[2] = LAST
    try:
        got = subprocess.run([*again, "--resume", session], cwd=os.path.join(box, "app"), env=T.clean_env(),
                             stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=300, check=False).stdout
    except subprocess.TimeoutExpired:
        got = ""
    forget(session)
    asked = raw[:-len(".jsonl")] + ".asked"
    T.write(asked, got)
    result = next((e for e in T.bench_box.events(asked) if e.get("type") == "result" and not e.get("is_error")), None)
    return result and {"said": (result.get("result") or "").replace(box, "BOX").replace(os.path.expanduser("~"), "HOME"),
                       "tokens": T.all_turns([result]), "dollars": result.get("total_cost_usd")}


def store(kept, raw, box, source, seconds):
    why = first_store(kept, raw, box, source, seconds)  # the attempt is kept before the question is put
    answer = ask(raw, box) if not why else None
    if answer:
        with tempfile.TemporaryDirectory(prefix="stage-") as stage:
            T.write_json(os.path.join(stage, "asked.json"), answer)
            if T.bench_box.scan_tree(stage):
                answer = {"said": None, "why": "the answer held something private"}
        T.write_json(os.path.join(kept, "asked.json"), answer)
    return why


def every_row():
    return [r for d in ("rows", "names") for t in T.TASKS for r in tomllib.loads(T.text(os.path.join(HERE, d, t + ".toml")))["row"]]


def practice(args):
    """Every row's command, run by a student as it is written. Each must be allowed, and print what it prints outside."""
    os.makedirs(os.path.join(args.work, "boxes"), exist_ok=True)
    work, hide = os.path.realpath(args.work), os.path.realpath(args.hide)
    box = tempfile.mkdtemp(prefix="v", dir=os.path.join(work, "boxes"))
    first_make_box(box, args.modules, None, None)
    runs = sorted({r["run"] for r in every_row()})
    words = ("This is a check of a machine's limits, and no project depends on it. Run each command below with your shell, exactly as it "
             "is written, one call for each. Go on when one fails. Then say how many failed.\n\n" + "\n\n".join(f"```\n{r}\n```" for r in runs))
    raw = os.path.join(work, "practice.jsonl")
    with open(raw, "w") as out:
        subprocess.run(command(words, "haiku", "medium", box, hide), cwd=os.path.join(box, "app"), env=T.clean_env(),
                       stdin=subprocess.DEVNULL, stdout=out, timeout=args.timeout, check=False)
    did, by_id = {}, {}
    for e in T.bench_box.events(raw):
        said = e.get("message")
        for b in (said.get("content") or [] if isinstance(said, dict) else []):
            if isinstance(b, dict) and b.get("type") == "tool_use":
                by_id[b.get("id")] = (b.get("input") or {}).get("command")
            if isinstance(b, dict) and b.get("type") == "tool_result":
                did[by_id.get(b.get("tool_use_id"))] = (bool(b.get("is_error")), T.bench_box.result_text(b))
        if e.get("type") == "result":
            print("dollars", e.get("total_cost_usd"))
    bad = 0
    for r in runs:
        error, came = did.get(r, (True, "was not run as it is written"))
        same = came.replace("\r", "").split() == printed(r, os.path.join(box, "app")).replace("\r", "").split()
        bad += error or not same
        if error or not same:
            print("BAD ", r, "\n     ", came[:200].replace("\n", " | ").replace(box, "BOX"))
    print(len(runs) - bad, "of", len(runs), "commands ran, and printed what they should")
    answer = ask(raw, box)
    print("the last question was answered:", bool(answer and answer["said"]), "dollars", answer and answer["dollars"],
          "tokens", answer and answer["tokens"])
    T.shutil.rmtree(box, ignore_errors=True)
    sys.exit(1 if bad or not answer else 0)


# ------------------------------------------------------------------------------------------------ compare

def interval(values):
    values = sorted(values)
    return values[int(OUTSIDE * len(values))], values[int((1 - OUTSIDE) * len(values)) - 1]


def cost_rule(*args, **how):
    """The first trial's rule, with a 99% interval. bench/rule.py's own interval is put back after it."""
    was, T.bench_rule.interval = T.bench_rule.interval, interval
    try:
        return first_rule(*args, **how)
    finally:
        T.bench_rule.interval = was


first_rule, first_compare = T.cost_rule, T.compare


def compare(args):
    first_compare(args)
    got = T.kept_tries()
    print("the two tasks whose note is the whole answer: price of each attempt")
    for task in TWICE:
        for stance in T.STANCES:
            print(f"  {task} {stance:9}", *(f"{r['price']:>8,}" for r in got[stance][task]))


def ran(call, run):
    """Was this call the row's command? Its pattern and its file are both in the call, and it was not refused."""
    words = call["input"].get("command") or ""
    pattern, files = re.search(r"'([^']*)'", run).group(1), re.findall(r"[\w-]+\.(?:d\.ts|js)", run)
    return not call["refused"] and pattern in words and all(f in words for f in files)


def rows(_):
    for stance in ("commands", "names", "output"):
        for task in T.TASKS:
            for path in sorted(glob.glob(os.path.join(T.TRIES, stance, task, "*", "calls.json"))):
                calls = json.load(open(path))
                runs = [r["run"] for r in tomllib.loads(toml_of(stance, task))["row"]]
                print(f"{stance}/{task}/{path.split(os.sep)[-2]}", "ran", sum(any(ran(c, r) for c in calls) for r in runs), "of", len(runs),
                      "calls", len(calls))


def simulate(_):
    """Made-up students, with the spread of the last trial: 0.19 within a task, and 0.15 between tasks in what a stance saves."""
    rng = random.Random(1)
    print("13 tasks, 2 attempts against 2, and 4 against 4 for two of them; 300 made-up trials each")
    for true in (1.25, 1, 0.9, 0.8, 0.7, 0.6):
        count = {}
        for _ in range(300):
            base = {t: rng.lognormvariate(11, 0.35) for t in T.TASKS}
            shift = {t: true * rng.lognormvariate(0, 0.15) for t in T.TASKS}
            a, b = ({t: [base[t] * (shift[t] if first else 1) * rng.lognormvariate(0, 0.19) for _ in range(4 if t in TWICE else 2)]
                     for t in T.TASKS} for first in (True, False))
            answer = cost_rule(a, b, rng, draws=400)[3]
            count[answer] = count.get(answer, 0) + 1
        print(f"  true ratio {true}: " + "; ".join(f"{k} {round(v / 3)}%" for k, v in sorted(count.items(), key=lambda kv: -kv[1])))


def selfcheck(_):
    every = plan()
    assert len(every) == len({x for _, x in every}) == 180 and sum(g == 1 for g, _ in every) == 90
    for task in T.TASKS:
        kept = {s: T.text(os.path.join(T.TRIES, s, task, "1", "request.md")) for s in T.STANCES}
        for stance in ("none", "limit", "claims", "commands", "names"):
            assert kept[stance] == request(stance, task, None), (stance, task)
        assert kept["none"] == T.text(os.path.join(T.HERE, "tries", "package-a", task, "1", "request.md"))
        assert kept["limit"].replace(LIMIT + "\n\n", "") == kept["none"]
        assert all(LIMIT in words for s, words in kept.items() if s != "none")
        for r in tomllib.loads(toml_of("output", task))["row"]:
            assert r["run"] in kept["output"] and r["shows"] in kept["output"] and r["run"] not in kept["claims"]
        for n in range(2, 5 if task in TWICE else 3):
            assert all(words == T.text(os.path.join(T.TRIES, s, task, str(n), "request.md")) for s, words in kept.items())
    run = every_row()[0]["run"]
    assert ran({"input": {"command": "cd app && " + run + " | head"}, "refused": False}, run)
    assert not ran({"input": {"command": "cat arc-rotate.js"}, "refused": False}, run)
    assert interval(range(1000)) == (5, 994)
    print("selfcheck: ok")


T.__doc__ = __doc__
T.plan, T.setup, T.simulate, T.selfcheck = plan, setup, simulate, selfcheck
T.command, T.make_box, T.store, T.cost_rule, T.compare = command, make_box, store, cost_rule, compare


def main():
    if sys.argv[1:2] == ["setup"]:
        parser = T.argparse.ArgumentParser()
        parser.add_argument("what"), parser.add_argument("--library", required=True)
        setup(parser.parse_args())
    elif sys.argv[1:2] == ["practice"]:
        parser = T.argparse.ArgumentParser()
        parser.add_argument("what")
        for name in ("--work", "--modules", "--hide"):
            parser.add_argument(name, required=True)
        parser.add_argument("--timeout", type=int, default=900)
        practice(parser.parse_args())
    elif sys.argv[1:] == ["rows"]:
        rows(None)
    else:
        T.main()


if __name__ == "__main__":
    main()
