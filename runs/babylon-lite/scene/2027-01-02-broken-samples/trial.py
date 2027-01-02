#!/usr/bin/env python3
"""The script of the trial of 2027-01-02-broken-samples. README.md beside it holds the plan.

It runs the scripts of 2027-01-02-goal-only and 2027-01-02-mishaps on the samples Y1 to Y5.

    trial.py facts    --modules M                        run every fact that no sample needs on the library
    trial.py setup                                       write tries/<stance>/<task>/<n>/{request.md,setup.json}
    trial.py models                                      ask each model one word, and print which model answered
    trial.py probe | practice --work W --modules M --hide DIR
    trial.py launch --work W --modules M --hide DIR --group 1|2 --stop DOLLARS [--at-once N]
    trial.py grade  --modules M
    trial.py tally [--strict] | compare | simulate | selfcheck
"""
import argparse, importlib.util, json, os, random, re, shutil, statistics, subprocess, sys, tempfile, tomllib

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("goal_trial", os.path.join(HERE, "..", "2027-01-02-goal-only", "trial.py"))
G = importlib.util.module_from_spec(spec)
spec.loader.exec_module(G)
M, T = G.M, G.T

T.HERE = HERE
T.TRIES = os.path.join(HERE, "tries")
T.TASKS = ["Y1", "Y2", "Y3", "Y4", "Y5"]
TELL = ("These notes say how the library behaves. Each was checked against this exact release. Rely on them, and do not check them "
        "against the library again. Look in the library only for what you still need to know.\n\n")
T.STANCES = {s: ("haiku", "medium", 6, None) for s in ("none", "list", "fact")}
PAIRS = [("fact", "none"), ("list", "none"), ("list", "fact")]
OUTSIDE = 0.05 / len(PAIRS) / 2  # of the drawn ratios, left out at each end
T.SEED = 20270103
M.HOLD = {s: 0.4 for s in T.STANCES}


def facts():
    key, others = (tomllib.loads(T.text(os.path.join(HERE, "facts", n + ".toml"))) for n in ("key", "others"))
    return key, others


def notes(stance, task):
    """`fact` holds the one fact that the sample turns on. `list` holds all 20, in one order for every attempt."""
    key, others = facts()
    if stance == "none":
        return None
    some = [key[task]] if stance == "fact" else [*key.values(), *others.values()]
    random.Random(T.SEED).shuffle(some)
    return TELL + "\n".join("- " + x for x in some)


def plan():
    """Group 1 is the first two attempts of each stance at each sample. Group 2 is the other four. Each is shuffled."""
    out = []
    for group, numbers in ((1, (1, 2)), (2, (3, 4, 5, 6))):
        some = [(s, t, n) for s in T.STANCES for t in T.TASKS for n in numbers]
        random.Random(T.SEED + group).shuffle(some)
        out += [(group, x) for x in some]
    return out


T.plan = M.plan = plan


def setup(_):
    form = T.text(os.path.join(HERE, "request.md"))
    for group, (stance, task, n) in plan():
        model, effort, _, _ = T.STANCES[stance]
        kept, held = os.path.join(T.TRIES, stance, task, str(n)), notes(stance, task)
        if os.path.exists(kept):
            sys.exit(f"{kept} is there already")
        words = form.replace("@GUIDE@", held) if held else form.replace("@GUIDE@\n\n", "")
        T.write(os.path.join(kept, "request.md"), words.replace("@ASK@", T.text(os.path.join(T.SET, "tasks", task, "ask.md")).strip()))
        T.write_json(os.path.join(kept, "setup.json"), {"stance": stance, "task": task, "n": n, "group": group, "model": model,
                                                        "effort": effort, "notes": None, "notes sha256": None, "did not run": []})
    print(len(plan()), "attempts set up")


T.setup = setup


# ---------------------------------------------------------------------------------------------- the student's box

def scene(app, task):
    """The sample with its fault, and the small scene that shows it. The scene is the set's check."""
    checks = os.path.join(T.SET, "checks")
    os.makedirs(os.path.join(app, "checks"))
    for name in ("helpers.ts", "card-helpers.ts"):
        shutil.copy(os.path.join(checks, name), os.path.join(app, "checks"))
    shutil.copy(os.path.join(T.SET, "tasks", task, "check.test.ts"), os.path.join(app, "checks", "scene.test.ts"))
    shutil.copy(os.path.join(checks, "vitest.config.ts"), app)
    where = T.text(os.path.join(T.SET, "tasks", task, "file.txt")).strip()
    shutil.copy(os.path.join(T.SET, "tasks", task, "plain.ts"), os.path.join(app, where))


def make_box(box, modules, task, source):
    app = os.path.join(box, "app")
    shutil.copytree(os.path.join(T.SET, "app"), app)
    os.makedirs(os.path.join(app, "src"))
    os.makedirs(os.path.join(box, "tmp"))
    T.write(os.path.join(box, "env.sh"), f"export TMPDIR='{box}/tmp'\n")
    shutil.copytree(modules, os.path.join(app, "node_modules"), symlinks=True)
    if task:
        scene(app, task)


T.make_box = make_box
goal_command = T.command


def command(words, model, effort, box, hide):
    """The last trial's command, with a temporary folder in the student's own box. All students shared one before."""
    # The harness takes its folder from the first name. Its shell did not, so the file named second is read before each command.
    return ["env", "-u", "CLAUDE_CODE_HOST_SHORT_TEMP_DIRS", "CLAUDE_CODE_TMPDIR=" + os.path.join(box, "tmp"),
            "CLAUDE_ENV_FILE=" + os.path.join(box, "env.sh"), *goal_command(words, model, effort, box, hide)]


T.command = G.command = command
# One more kind for `practice`: the shell's temporary folder is this box's own, and can be written to.
G.KINDS[1] = G.KINDS[1].replace("--include=*.js", "--include='*.js'")
G.KINDS.append("touch \"$TMPDIR/x\" && case \"$TMPDIR\" in */boxes/v*) echo quince;; *) echo \"shared: $TMPDIR\";; esac")
G.WORDS.append("quince")


def steps(raw):
    """What the student did, in order: R a file read or a search, E an edit, F the scene run and failed, P run and passed, o another call."""
    asked, out = {}, []
    for e in T.bench_box.events(raw):
        said = e.get("message")
        for b in (said.get("content") or [] if isinstance(said, dict) else []):
            if not isinstance(b, dict):
                continue
            if b.get("type") == "tool_use":
                asked[b.get("id")] = (b.get("name"), (b.get("input") or {}).get("command") or "")
            elif b.get("type") == "tool_result" and b.get("tool_use_id") in asked:
                name, shell = asked[b["tool_use_id"]]
                came = re.sub(r"\x1b\[[0-9;]*m", "", T.bench_box.result_text(b))
                line = re.search(r"^\s*Tests\s+(.*)$", came, re.M)
                if name == "Bash" and "vitest" in shell and line:
                    out.append("F" if "failed" in line.group(1) else "P")
                elif name in ("Edit", "Write"):
                    out.append("E")
                elif name in ("Read", "Grep", "Glob") or T.SEARCH.search(shell) or T.READS.search(shell):
                    out.append("R")
                else:
                    out.append("o")
    return "".join(out)


first_store = T.store


def store(kept, raw, box, source, seconds):
    """Keeps what the student did, step by step. The handed-over scene is not kept 90 times: its state is noted."""
    there = os.path.join(box, "app", "checks")
    with tempfile.TemporaryDirectory() as made:
        os.makedirs(os.path.join(made, "src"))
        scene(made, kept.split(os.sep)[-2])
        want = {n: T.text(os.path.join(made, "checks", n)) for n in os.listdir(os.path.join(made, "checks"))}
    has = {n: T.text(os.path.join(there, n)) for n in os.listdir(there)} if os.path.isdir(there) else {}
    same = all(has.get(n) == words for n, words in want.items())
    if same:
        for n in want:
            os.remove(os.path.join(there, n))
    why = first_store(kept, raw, box, source, seconds)
    if not why:
        path = os.path.join(kept, "record.json")
        record = json.load(open(path))
        record["scene"], record["steps"] = "as handed over" if same else "changed", steps(raw)
        T.write_json(path, record)
    return why


T.store = store


# ---------------------------------------------------------------------------------------------- compare

def interval(values):
    ordered = sorted(values)
    cut = int(len(ordered) * OUTSIDE)
    return ordered[cut], ordered[-1 - cut]


def rule(a, b, rng, draws=10000):
    """a, b: sample -> the price of each attempt. The ratio of the sums of the samples' means. The attempts of each
    sample are drawn again, and the five samples stay: so the answer is about these five."""
    def total(x):
        return sum(statistics.fmean(v) for v in x.values())
    ratio = total(a) / total(b)
    low, high = interval([total({t: rng.choices(v, k=len(v)) for t, v in a.items()}) / total({t: rng.choices(v, k=len(v)) for t, v in b.items()})
                          for _ in range(draws)])
    if high < 1:
        answer = "shown: costs less, by a fifth or more" if ratio <= 0.8 else "costs less, by under a fifth"
    elif low > 1:
        answer = "shown: costs more, by a quarter or more" if ratio >= 1.25 else "costs more, by under a quarter"
    elif low > 0.8 and high < 1.25:
        answer = "no saving as large as a fifth, and no cost as large as a quarter"
    else:
        answer = "cannot tell"
    return ratio, low, high, answer


def first_try(done):
    """Did the first run of the scene after the first edit pass? None when it was not run after an edit."""
    after = re.sub(r"[Ro]", "", done.partition("E")[2])
    run = re.search(r"[FP]", after)
    return run and run.group() == "P"


def compare(_):
    got = T.kept_tries()
    print(f"{'stance':7}{'right':>10}{'price':>10}{'dollars':>9}{'seconds':>9}{'requests':>10}{'reasoning':>11}{'library files':>15}{'first try':>11}")
    for s in T.STANCES:
        every = [r for rs in got[s].values() for r in rs]
        def mean(f):
            return statistics.fmean(f(r) for r in every)
        print(f"{s:7}{sum(r['passed'] for r in every):>4} of {len(every):<2}{mean(lambda r: r['price']):>10,.0f}{mean(lambda r: r['dollars']):>9.3f}"
              f"{mean(lambda r: r['seconds']):>9.0f}{mean(lambda r: r['requests']):>10.1f}{mean(lambda r: r['tokens']['of the output, thinking']):>11,.0f}"
              f"{mean(lambda r: r['hunted']['library files named']):>15.1f}{sum(bool(first_try(r['steps'])) for r in every):>5} of {len(every)}")
    print("\nprice, mean by sample (right)")
    for t in T.TASKS:
        print(f"  {t}", *(f"{s} {statistics.fmean(r['price'] for r in got[s][t]):>9,.0f} ({sum(r['passed'] for r in got[s][t])} of {len(got[s][t])})  " for s in T.STANCES))
    for label, f in (("price", lambda r: r["price"]), ("seconds", lambda r: r["seconds"])):
        print(f"\n{label}")
        for x, y in PAIRS:
            a, b = ({t: [f(r) for r in got[s][t]] for t in T.TASKS} for s in (x, y))
            ratio, low, high, answer = rule(a, b, random.Random(T.SEED))
            print(f"  {x} against {y}: {ratio:.2f} ({low:.2f} to {high:.2f})" + (f": {answer}" if label == "price" else ""))


def simulate(_):
    """The rule on made-up students: six attempts at each of five samples, spread as the last trials' were."""
    rng = random.Random(1)
    for spread in (0.35, 0.5):
        for true in (1, 0.8, 0.7, 0.6, 0.5):
            count = {}
            for _ in range(200):
                base = {t: rng.lognormvariate(11, 0.5) for t in T.TASKS}
                a = {t: [base[t] * true * rng.lognormvariate(0, spread) for _ in range(6)] for t in T.TASKS}
                b = {t: [base[t] * rng.lognormvariate(0, spread) for _ in range(6)] for t in T.TASKS}
                answer = rule(a, b, rng, 400)[3]
                count[answer] = count.get(answer, 0) + 1
            print(f"spread {spread}, true ratio {true}:", "; ".join(f"{k} {v / 2:.0f}%" for k, v in sorted(count.items(), key=lambda kv: -kv[1])))


def run_facts(args):
    with tempfile.TemporaryDirectory() as made:
        os.makedirs(os.path.join(made, "checks"))
        for name in ("helpers.ts", "card-helpers.ts"):
            shutil.copy(os.path.join(T.SET, "checks", name), os.path.join(made, "checks"))
        shutil.copy(os.path.join(T.SET, "checks", "vitest.config.ts"), made)
        shutil.copy(os.path.join(T.SET, "app", "package.json"), made)
        shutil.copy(os.path.join(HERE, "facts", "others.test.ts"), os.path.join(made, "checks"))
        os.symlink(os.path.abspath(args.modules), os.path.join(made, "node_modules"))
        sys.exit(subprocess.run(["npx", "vitest", "run"], cwd=made, check=False).returncode)


def selfcheck(_):
    every, (key, others) = [x for _, x in plan()], facts()
    assert len(every) == len(set(every)) == 90 and sum(g == 1 for g, _ in plan()) == 30
    assert list(key) == T.TASKS and len(others) == 15
    tested = re.findall(r"\bn\d\d\b", " ".join(re.findall(r'^it\("([^"]*)"', T.text(os.path.join(HERE, "facts", "others.test.ts")), re.M)))
    assert sorted(tested) == sorted(others), "a fact has no test"
    for stance, task, n in every:
        words = T.text(os.path.join(T.TRIES, stance, task, str(n), "request.md"))
        assert T.text(os.path.join(T.SET, "tasks", task, "ask.md")).strip() in words and "@GUIDE@" not in words
        assert words.count("\n- ") == {"none": 0, "list": 20, "fact": 1}[stance] and (key[task] in words) == (stance != "none")
    rng = random.Random(1)
    same = {t: [100, 110, 105] for t in T.TASKS}
    assert rule(same, same, rng)[3].startswith("no saving") and rule({t: [50, 55, 52] for t in T.TASKS}, same, rng)[3].startswith("shown: costs less")
    assert first_try("RFREoP") and not first_try("REFEP") and first_try("RRE") is None
    assert command("x", "haiku", "medium", "/b", "/h")[5] == "claude"
    print("selfcheck: ok")


M.selfcheck = selfcheck

if __name__ == "__main__":
    what = sys.argv[1] if sys.argv[1:] else None
    if what in ("facts", "practice", "compare", "simulate"):
        parser = argparse.ArgumentParser()
        parser.add_argument("what")
        for name in {"facts": ["--modules"], "practice": ["--work", "--modules", "--hide"]}.get(what, []):
            parser.add_argument(name, required=True)
        {"facts": run_facts, "practice": G.practice, "compare": compare, "simulate": simulate}[what](parser.parse_args())
    else:
        M.main()
