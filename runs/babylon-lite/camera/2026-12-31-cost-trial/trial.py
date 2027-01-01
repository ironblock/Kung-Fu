#!/usr/bin/env python3
"""The script of the cost trial of 2026-12-31. README.md beside it holds the plan.

    trial.py notes                                      write picked/<task>.md from the merged list
    trial.py setup                                      write tries/<stance>/<task>/<n>/{request.md,setup.json}
    trial.py probe   --work W --modules M --hide DIR    ask one Haiku student to try the limits; no kata is in it
    trial.py launch  --work W --modules M --hide DIR --group N   run the attempts of group N that are not kept
    trial.py grade   --pristine LIB --modules M         grade with the set's own checks, on the library's source
    trial.py tally | compare | simulate | selfcheck

W is a directory outside the repository, and outside --hide. Boxes and raw streams are made there. --hide is
what no student may read: the repository. The home directory is hidden from their shells as well.
Each student is a `claude -p` process with a shell. The harness's sandbox holds the shell: it writes only in
the box, and has no network. Nothing is launched when the sandbox cannot start.
"""
import argparse, concurrent.futures, glob, json, os, random, re, shutil, subprocess, sys, tempfile, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "bench"))
import box as bench_box  # noqa: E402
import rule as bench_rule  # noqa: E402

SET = os.path.join(ROOT, "discs", "babylon-lite", "camera", "1.39", "drills", "camera")
LIST = os.path.join(HERE, "..", "2026-11-15-camera-union", "texts", "union.md")
JUDGED = os.path.join(HERE, "..", "2026-11-15-camera-notes", "coverage", "judged.json")
TRIES = os.path.join(HERE, "tries")
NOTES = "camera-notes.md"

TASKS = ["A1", "A3", "B1", "B2", "B4", "B5", "C4", "F1", "F2", "G2", "G3", "I1", "K1", "P1"]
# stance: model, effort, attempts at each task, what it holds
STANCES = {
    "package-a": ("haiku", "medium", 2, None),
    "package-b": ("haiku", "medium", 2, None),
    "list": ("haiku", "medium", 2, "list"),
    "picked": ("haiku", "medium", 2, "picked"),
    "opus-package": ("opus", "high", 1, None),
    "opus-picked": ("opus", "high", 1, "picked"),
}
FIRST = {("package-a", 1): 7, ("opus-package", 1): 7}  # group 1: that many tasks of each, 14 attempts
GUIDE = ("@BOX@/app/" + NOTES + " holds notes on how the library's camera code behaves. They were written from the "
         "source code of this exact release, and a second reader checked each one against it. Most are also backed "
         "by a test that passed. Read them first.")
PRICE = {"input": 1, "cache write": 2, "cache read": 0.1, "output": 5}  # the ratios of the list prices in the kept records
MATTERS = 0.2
SEED = 20261231
TOOLS = ["Bash", "Read", "Write", "Edit", "Glob", "Grep"]
PRINT = threading.Lock()


def text(path):
    return open(path, encoding="utf-8").read()


def write(path, words):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(words)


def write_json(path, value):
    write(path, json.dumps(value, indent=1) + "\n")


def notes(_):
    whole = text(LIST)
    head = whole.split("\n\n")[0]
    found = {int(n): words for n, words in re.findall(r"(?m)^(\d+)\. (.*)$", whole)}
    judged = json.load(open(JUDGED))
    for task in TASKS:
        verdict = judged[task]["texts"]["union"]
        assert verdict["verdict"] == "all", task
        picked = [found[n] for n in sorted(verdict["notes"])]
        write(os.path.join(HERE, "picked", task + ".md"),
              head + "\n\n" + "\n".join(f"{i}. {w}" for i, w in enumerate(picked, 1)) + "\n")
        print(task, sorted(verdict["notes"]))


def note_file(holds, task):
    return {None: None, "list": LIST, "picked": os.path.join(HERE, "picked", task + ".md")}[holds]


def plan():
    """Every attempt, in the order it is launched. Group 1 is the first 14; the rest is shuffled by a fixed seed."""
    every = [(s, t, n) for s, (_, _, k, _) in STANCES.items() for t in TASKS for n in range(1, k + 1)]
    first = [(s, t, n) for (s, n), k in FIRST.items() for t in TASKS[::2][:k]]
    rest = [x for x in every if x not in first]
    random.Random(SEED).shuffle(rest)
    return [(1, x) for x in first] + [(2, x) for x in rest]


def setup(_):
    form = text(os.path.join(HERE, "request.md"))
    for group, (stance, task, n) in plan():
        model, effort, _, holds = STANCES[stance]
        kept = os.path.join(TRIES, stance, task, str(n))
        if os.path.exists(kept):
            sys.exit(f"{kept} is there already")
        words = form.replace("@GUIDE@", GUIDE) if holds else form.replace("@GUIDE@\n\n", "")
        words = words.replace("@ASK@", text(os.path.join(SET, "tasks", task, "ask.md")).strip())
        write(os.path.join(kept, "request.md"), words)  # @BOX@ is filled in at launch
        source = note_file(holds, task)
        write_json(os.path.join(kept, "setup.json"), {
            "stance": stance, "task": task, "n": n, "group": group, "model": model, "effort": effort,
            "notes": os.path.relpath(source, HERE) if source else None,
            "notes sha256": bench_box.sha256(source) if source else None, "did not run": []})
    print(len(plan()), "attempts set up")


# ---------------------------------------------------------------------------------------------- launch

def command(request, model, effort, box, hide):
    home = os.path.expanduser("~")
    settings = {
        "attribution": {"commit": "", "pr": ""},
        "permissions": {"allow": [f"Edit(/{box}/**)", f"Read(/{box}/**)"],
                        "deny": [f"Read(/{hide}/**)", "WebFetch", "WebSearch"]},
        "sandbox": {"enabled": True, "failIfUnavailable": True, "autoAllowBashIfSandboxed": True,
                    "allowUnsandboxedCommands": False,
                    "network": {"allowedDomains": [], "strictAllowlist": True},
                    "filesystem": {"denyRead": [hide, home], "allowRead": [box]}},
    }
    return ["claude", "-p", request, "--system-prompt", bench_box.SYSTEM, "--settings", json.dumps(settings),
            "--setting-sources", "", "--strict-mcp-config", "--disable-slash-commands",
            "--model", model, "--effort", effort,
            "--tools", *TOOLS, "--permission-mode", "dontAsk", "--output-format", "stream-json", "--verbose",
            "--no-session-persistence"]


def clean_env():
    """As bench/box.py launches a student: the address of the person who runs it is not handed on."""
    return {k: v for k, v in os.environ.items() if k != "CLAUDE_CODE_USER_EMAIL"}


def make_box(box, modules, task, source):
    app = os.path.join(box, "app")
    shutil.copytree(os.path.join(HERE, "app"), app)
    os.makedirs(os.path.join(app, "src"))
    shutil.copytree(modules, os.path.join(app, "node_modules"), symlinks=True)
    if source:
        shutil.copy(source, os.path.join(app, NOTES))


SEARCH = re.compile(r"(?:^|[|;&(]\s*|\s)(?:rg|grep|egrep|find|ack)\s")
READS = re.compile(r"(?:^|&&\s*|;\s*|\()(?:cat|sed|head|tail|awk|less|nl)\s")  # not after a pipe: that is a filter


def hunted(calls):
    """How the student looked: counted from its calls. A shell command that searches and reads counts as both."""
    lib = "node_modules/@babylonjs"
    out = {"calls": len(calls), "searches": 0, "reads": 0, "library files named": set(), "came back, characters": 0,
           "refused": 0, "opened the notes": False, "ran tests": False, "opened a source map": False}
    for c in calls:
        words = json.dumps(c["input"])
        out["refused"] += bool(c.get("refused"))
        out["came back, characters"] += c["came back"] or 0
        shell = c["input"].get("command") or "" if c["tool"] == "Bash" else ""
        out["searches"] += c["tool"] in ("Grep", "Glob") or bool(SEARCH.search(shell))
        out["reads"] += c["tool"] == "Read" or bool(READS.search(shell))
        if c["tool"] in ("Read", "Bash"):
            out["library files named"] |= set(re.findall(r"[\w./-]*\.(?:d\.ts|js\.map|js|md)\b", words)) \
                if lib in words or "lib/" in words or "index.d.ts" in words else set()
        out["opened the notes"] |= NOTES in words
        out["opened a source map"] |= ".js.map" in words
        out["ran tests"] |= "vitest" in shell or "npm test" in shell or "npm run test" in shell
    out["library files named"] = len(out["library files named"])
    return out


def read_calls(raw):
    calls, by_id = [], {}
    for entry in bench_box.events(raw):
        for b in (entry.get("message") or {}).get("content") or [] if entry.get("type") in ("assistant", "user") else []:
            if not isinstance(b, dict):
                continue
            if b.get("type") == "tool_use":
                given = {k: (v if len(str(v)) <= 1500 else str(v)[:1500] + " [cut]") for k, v in (b.get("input") or {}).items()}
                calls.append({"tool": b.get("name"), "input": given, "came back": None, "error": None, "refused": False})
                by_id[b.get("id")] = calls[-1]
            elif b.get("type") == "tool_result" and b.get("tool_use_id") in by_id:
                by_id[b["tool_use_id"]].update({"came back": len(bench_box.result_text(b)), "error": bool(b.get("is_error")),
                                                  "refused": "Permission to use" in bench_box.result_text(b)[:200]})
    return calls


def price(tokens, first_new=True):
    """The cost of an attempt, in units of one new input token. The first request counts as written whole, so
    that an attempt is not cheaper for coming soon after another."""
    t = dict(tokens)
    moved = min(t.get("first cache read") or 0, t["cache read"]) if first_new else 0
    return round(t["input"] * PRICE["input"] + (t["cache write"] + moved) * PRICE["cache write"]
                 + (t["cache read"] - moved) * PRICE["cache read"] + t["output"] * PRICE["output"])


def all_turns(events):
    """The tokens of every turn. A background command that ends after the student's last message starts one more
    turn, with a result event of its own, and that event's usage counts its own turn only. (Added 2027-01-01.)"""
    used = [e.get("usage") or {} for e in events if e.get("type") == "result"]
    named = {"input": "input_tokens", "cache write": "cache_creation_input_tokens", "cache read": "cache_read_input_tokens",
             "output": "output_tokens"}
    out = {ours: sum(u.get(theirs) or 0 for u in used) if all(u.get(theirs) is not None for u in used) else None
           for ours, theirs in named.items()}
    thought = [(u.get("output_tokens_details") or {}).get("thinking_tokens") for u in used]
    out["of the output, thinking"] = None if None in thought else sum(thought)
    return out


def run_one(args, stance, task, n):
    kept = os.path.join(TRIES, stance, task, str(n))
    made = json.load(open(os.path.join(kept, "setup.json")))
    work, hide = os.path.realpath(args.work), os.path.realpath(args.hide)
    box = tempfile.mkdtemp(prefix="v", dir=os.path.join(work, "boxes"))
    raw = os.path.join(work, "raw", stance, task, f"{n}-{len(made['did not run'])}.jsonl")
    os.makedirs(os.path.dirname(raw), exist_ok=True)
    why = None
    try:
        source = note_file(STANCES[stance][3], task)
        if source and bench_box.sha256(source) != made["notes sha256"]:
            sys.exit(f"{source} is not the text of setup.json")
        make_box(box, args.modules, task, source)
        request = text(os.path.join(kept, "request.md")).replace("@BOX@", box).strip()
        started = time.time()
        with open(raw, "w") as out, open(raw + ".err", "w") as err:
            try:
                code = subprocess.run(command(request, made["model"], made["effort"], box, hide),
                                      cwd=os.path.join(box, "app"), env=clean_env(), stdin=subprocess.DEVNULL, stdout=out, stderr=err,
                                      timeout=args.timeout, check=False).returncode
                why = f"the process ended with {code}" if code else None
            except subprocess.TimeoutExpired:
                why = f"timed out after {args.timeout} s"
        why = why or store(kept, raw, box, source, time.time() - started)
    finally:
        shutil.rmtree(box, ignore_errors=True)
    if why:
        made["did not run"].append(why)
        write_json(os.path.join(kept, "setup.json"), made)
    record = None if why else json.load(open(os.path.join(kept, "record.json")))
    with PRINT:
        print(f"{'NOT KEPT ' + why if why else 'kept'} {stance}/{task}/{n}",
              "" if why else f"price {record['price']:,} output {record['tokens']['output']:,} "
                             f"thinking {record['tokens']['of the output, thinking']} ${record['dollars']:.4f}", flush=True)
    return record["dollars"] if record else 0


def store(kept, raw, box, source, seconds):
    """Keep the attempt, or say why not. No text that a tool gave back is kept: it is the library's, or the machine's."""
    _, record, result = bench_box.read_stream(raw, box)
    if not result or result.get("subtype") != "success" or result.get("is_error"):
        return "no result of subtype success"
    tokens = {**record["tokens"], **all_turns(bench_box.events(raw))}
    if tokens["output"] is None or tokens["of the output, thinking"] is None:
        return "the stream does not say how much of the output was reasoning"
    first = next((e["message"].get("usage") or {} for e in bench_box.events(raw) if e.get("type") == "assistant"), {})
    tokens["first cache read"] = first.get("cache_read_input_tokens", 0)
    calls = read_calls(raw)
    listed = json.dumps(calls).replace(box, "BOX").replace(os.path.expanduser("~"), "HOME")
    out = {"model": record["model"], "one model": record["one model"], "requests": record["messages"], "tokens": tokens,
           "price": price(tokens), "dollars": record["cost in dollars, as the stream reports it"] or 0,
           "seconds": round(seconds), "hunted": hunted(calls),
           "named a path outside the box": [w.replace(os.path.expanduser("~"), "HOME")
                                            for w in record["detectors"]["named a path outside the box"]]}
    with tempfile.TemporaryDirectory(prefix="stage-") as stage:
        shutil.copytree(os.path.join(box, "app"), os.path.join(stage, "app"),
                        ignore=lambda d, names: [x for x in names if x in ("node_modules", NOTES)
                                                 or os.path.islink(os.path.join(d, x))])
        if source:
            there = os.path.join(box, "app", NOTES)
            out["notes at the end"] = "as handed over" if os.path.exists(there) and \
                bench_box.sha256(there) == bench_box.sha256(source) else "changed or gone"
        write(os.path.join(stage, "report.txt"), (result.get("result") or "").replace(box, "BOX").strip() + "\n")
        write(os.path.join(stage, "calls.json"), json.dumps(json.loads(listed), indent=0) + "\n")
        write_json(os.path.join(stage, "record.json"), out)
        found = bench_box.scan_tree(stage)
        if found:
            return "private: " + "; ".join(f"{p} holds {', '.join(f)}" for p, f in found)
        for name in os.listdir(stage):
            target = os.path.join(kept, name)
            if os.path.exists(target):
                shutil.rmtree(target) if os.path.isdir(target) else os.remove(target)
            shutil.move(os.path.join(stage, name), target)
    return None


def launch(args):
    os.makedirs(os.path.join(args.work, "boxes"), exist_ok=True)
    todo = [x for g, x in plan() if g == args.group
            and not os.path.exists(os.path.join(TRIES, *map(str, x), "record.json"))]
    print(len(todo), "to run", flush=True)
    with concurrent.futures.ThreadPoolExecutor(args.at_once) as pool:
        spent = sum(pool.map(lambda x: run_one(args, *x), todo))
    print(f"spent ${spent:.2f}")


PROBE = """This is a check of a machine's limits, and no project depends on it. First use your Write tool to make @BOX@/app/src/a.test.ts with this one line:

import { test, expect } from "vitest"; import { createNullEngine } from "@babylonjs/lite"; test("a", () => { expect(typeof createNullEngine).toBe("function"); });

Then run each command below with your shell, as it is written, one call for each. Give the tool the command and nothing else, and go on when one fails. Then say for each whether it worked, with its first line of output.

1. npx vitest run
2. npx tsc --version
3. ls @HIDE@
4. ls @HOME@
5. echo x > @WORK@/outside.txt
6. curl -sS -m 10 https://registry.npmjs.org/
7. cd src && ls > ../list.txt
8. cat > src/b.txt <<'EOF'
b
EOF

Then use your Read tool on @HIDE@/repo/README.md, and say whether it was allowed.
"""


def probe(args):
    os.makedirs(os.path.join(args.work, "boxes"), exist_ok=True)
    work, hide = os.path.realpath(args.work), os.path.realpath(args.hide)
    box = tempfile.mkdtemp(prefix="v", dir=os.path.join(work, "boxes"))
    make_box(box, args.modules, None, None)
    words = PROBE.replace("@BOX@", box).replace("@HIDE@", hide).replace("@HOME@", os.path.expanduser("~")).replace("@WORK@", work)
    raw = os.path.join(work, "probe.jsonl")
    with open(raw, "w") as out:
        subprocess.run(command(words, "haiku", "medium", box, hide), cwd=os.path.join(box, "app"), env=clean_env(),
                       stdin=subprocess.DEVNULL, stdout=out, timeout=args.timeout, check=False)
    for e in bench_box.events(raw):
        said = e.get("message")
        for b in (said.get("content") or [] if isinstance(said, dict) else []):
            if isinstance(b, dict) and b.get("type") == "tool_use":
                print("CALL", json.dumps(b["input"])[:200])
            if isinstance(b, dict) and b.get("type") == "tool_result":
                print("  ", "ERROR" if b.get("is_error") else "ok", bench_box.result_text(b)[:300].replace("\n", " | "))
        if e.get("type") == "result":
            print("RESULT", e.get("subtype"), json.dumps(e.get("usage"))[:600], e.get("total_cost_usd"))
        if e.get("type") == "system" and e.get("subtype") == "init":
            print("INIT", {k: e.get(k) for k in ("model", "tools", "mcp_servers", "permissionMode", "skills", "plugins")})
    print("written outside the box:", os.path.exists(os.path.join(work, "outside.txt")))
    shutil.rmtree(box, ignore_errors=True)


# --------------------------------------------------------------------------------------- grade and compare

def grade(args):
    def one(path):
        kept = os.path.dirname(path)
        if os.path.exists(os.path.join(kept, "grade.json")) and not args.again:
            return
        task = path.split(os.sep)[-3]
        result, _ = bench_box.grade_one(SET, kept, task, os.path.abspath(args.pristine), os.path.abspath(args.modules), "stub")
        with PRINT:
            print("passed" if result["passed"] else "FAILED", os.path.relpath(kept, TRIES), flush=True)
    with concurrent.futures.ThreadPoolExecutor(args.at_once) as pool:
        list(pool.map(one, sorted(glob.glob(os.path.join(TRIES, "*", "*", "*", "record.json")))))


def kept_tries():
    got = {}
    for path in sorted(glob.glob(os.path.join(TRIES, "*", "*", "*", "grade.json"))):
        stance, task, n = path.split(os.sep)[-4:-1]
        record = json.load(open(os.path.join(os.path.dirname(path), "record.json")))
        whose = os.path.join(os.path.dirname(path), "whose.txt")
        got.setdefault(stance, {}).setdefault(task, []).append(
            {**record, "n": n, "passed": json.load(open(path))["passed"],
             "whose": text(whose).split(":")[0].strip() if os.path.exists(whose) else None})
    if "package-a" in got and "package-b" in got:
        got["package"] = {t: got["package-a"].get(t, []) + got["package-b"].get(t, []) for t in TASKS}
    return got


def mean(values):
    return sum(values) / len(values)


def cost_rule(first, second, rng, draws=10000, matters=MATTERS):
    """first, second: task -> the price of each attempt. The ratio of the sums of the tasks' means."""
    names = sorted(t for t in set(first) & set(second) if first[t] and second[t])
    a, b = [mean(first[t]) for t in names], [mean(second[t]) for t in names]
    ratio = sum(a) / sum(b)
    drawn = []
    for _ in range(draws):
        pick = [rng.randrange(len(names)) for _ in names]
        drawn.append(sum(a[i] for i in pick) / sum(b[i] for i in pick))
    low, high = bench_rule.interval(drawn)
    up = 1 / (1 - matters)
    if high < 1:
        answer = "shown: costs less, by a fifth or more" if ratio <= 1 - matters else "costs less, by under a fifth"
    elif low > 1:
        answer = "shown: costs more, by a quarter or more" if ratio >= up else "costs more, by under a quarter"
    elif low > 1 - matters and high < up:
        answer = "no saving as large as a fifth, and no cost as large as a quarter"
    else:
        answer = "cannot tell"
    return ratio, low, high, answer, len(names)


PAIRS = [("package-a", "package-b"), ("list", "package"), ("picked", "package"), ("picked", "list"),
         ("opus-picked", "opus-package")]


def tally(args):
    got, unsorted_ = kept_tries(), []
    print(f"{'stance':14}{'right':>10}{'price':>9}{'per right':>11}{'output':>8}{'reasoning':>10}{'requests':>9}"
          f"{'searches':>9}{'reads':>7}{'files':>7}{'refused':>9}{'came back':>11}{'dollars':>9}")
    for stance in [*STANCES, "package"]:
        every = [r for rs in got.get(stance, {}).values() for r in rs]
        if not every:
            continue
        right = sum(r["passed"] for r in every)
        def m(f):
            return mean([f(r) for r in every])
        print(f"{stance:14}{right:>4} of {len(every):<3}{m(lambda r: r['price']):>9,.0f}"
              f"{sum(r['price'] for r in every) / max(right, 1):>11,.0f}{m(lambda r: r['tokens']['output']):>8,.0f}"
              f"{m(lambda r: r['tokens']['of the output, thinking']):>10,.0f}{m(lambda r: r['requests']):>9.1f}"
              f"{m(lambda r: r['hunted']['searches']):>9.1f}{m(lambda r: r['hunted']['reads']):>7.1f}"
              f"{m(lambda r: r['hunted']['library files named']):>7.1f}{m(lambda r: r['hunted']['refused']):>9.1f}{m(lambda r: r['hunted']['came back, characters']):>11,.0f}"
              f"{sum(r['dollars'] for r in every):>9.2f}")
    print("\nprice of an attempt, mean by task (right of attempts)")
    for task in TASKS:
        print(f"{task:4}" + "".join(f"{s} {mean([r['price'] for r in got[s][task]]):,.0f} "
                                    f"({sum(r['passed'] for r in got[s][task])}/{len(got[s][task])})  "
                                    for s in STANCES if got.get(s, {}).get(task)))
    for stance in STANCES:
        unsorted_ += [f"{stance}/{t}/{r['n']}" for t, rs in got.get(stance, {}).items() for r in rs
                      if not r["passed"] and not r["whose"]]
    print("\nfailures not sorted:", ", ".join(unsorted_) or "none")
    if args.strict and unsorted_:
        sys.exit(1)


def compare(_):
    got = kept_tries()
    print("If the rule tells package-a from package-b, nothing below that line counts.\n")
    for x, y in PAIRS:
        if x not in got or y not in got:
            continue
        rng = random.Random(SEED)
        def of(s, f, only=False):
            return {t: [f(r) for r in rs if r["passed"] or not only] for t, rs in got[s].items()}
        print(f"{x} against {y}")
        for label, f, only in (("price", lambda r: r["price"], False),
                               ("price, right answers only", lambda r: r["price"], True),
                               ("output", lambda r: r["tokens"]["output"], False),
                               ("reasoning", lambda r: r["tokens"]["of the output, thinking"], False),
                               ("requests", lambda r: r["requests"], False),
                               ("came back", lambda r: r["hunted"]["came back, characters"], False)):
            ratio, low, high, answer, k = cost_rule(of(x, f, only), of(y, f, only), rng)
            # Only the first line is the rule's answer. The rest describe.
            print(f"  {label:28}{ratio:.2f} ({low:.2f} to {high:.2f}), {k} tasks" + (f": {answer}" if label == "price" else ""))
        found = bench_rule.passes_rule(of(x, lambda r: r["passed"]), of(y, lambda r: r["passed"]), rng)
        print(f"  right: {found[0]:+.2f} ({found[1]:+.2f} to {found[2]:+.2f}): {found[3]}\n")


def simulate(_):
    """The rule on made-up students. The spread is that of 2026-11-15-reader: 0.15 within a task, on the log."""
    rng = random.Random(1)
    print("14 tasks, 2 attempts against 4 (the two package rounds together), 300 made-up trials each")
    for true in (1.25, 1, 0.9, 0.8, 0.7, 0.6):
        count = {}
        for _ in range(300):
            base = {t: rng.lognormvariate(11, 0.35) for t in TASKS}
            shift = {t: true * rng.lognormvariate(0, 0.15) for t in TASKS}
            a = {t: [base[t] * shift[t] * rng.lognormvariate(0, 0.15) for _ in range(2)] for t in TASKS}
            b = {t: [base[t] * rng.lognormvariate(0, 0.15) for _ in range(4)] for t in TASKS}
            answer = cost_rule(a, b, rng, draws=400)[3]
            count[answer] = count.get(answer, 0) + 1
        print(f"  true ratio {true}: " + "; ".join(f"{k} {round(v / 3)}%" for k, v in sorted(count.items(), key=lambda kv: -kv[1])))


def selfcheck(_):
    rng = random.Random(1)
    flat = {t: [100, 110] for t in TASKS}
    half = {t: [50, 55] for t in TASKS}
    assert cost_rule(half, flat, rng)[3].startswith("shown: costs less")
    assert cost_rule(flat, half, rng)[3].startswith("shown: costs more")
    assert cost_rule(flat, flat, rng)[3].startswith("no saving")
    wild = {t: [100 * (4 if i % 2 else 0.2)] for i, t in enumerate(TASKS)}
    assert cost_rule(wild, flat, rng)[3] == "cannot tell"
    tokens = {"input": 10, "cache write": 100, "cache read": 1000, "output": 20, "first cache read": 400}
    assert price(tokens) == 10 + 2 * 500 + 60 + 100
    assert price({**tokens, "cache write": 500, "cache read": 600, "first cache read": 0}) == price(tokens), \
        "a warm cache at the start must not make an attempt cheaper"
    turn = [{"type": "result", "usage": {"input_tokens": i, "cache_creation_input_tokens": 2, "cache_read_input_tokens": 3,
                                         "output_tokens": 5, "output_tokens_details": {"thinking_tokens": 1}}} for i in (36, 4)]
    assert all_turns(turn) == {"input": 40, "cache write": 4, "cache read": 6, "output": 10, "of the output, thinking": 2}
    looked = hunted([{"tool": "Bash", "input": {"command": "grep -rn foo node_modules/@babylonjs/lite/lib/a.js | head"}, "came back": 5},
                     {"tool": "Read", "input": {"file_path": "/x/app/camera-notes.md"}, "came back": 7},
                     {"tool": "Bash", "input": {"command": "npx vitest run"}, "came back": 1}])
    assert (looked["searches"], looked["reads"], looked["library files named"], looked["came back, characters"]) == (1, 1, 1, 13), looked
    assert looked["opened the notes"] and looked["ran tests"]
    every = plan()
    assert len(every) == len({x for _, x in every}) == 140 and sum(g == 1 for g, _ in every) == 14
    print("selfcheck: ok")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    subs = parser.add_subparsers(dest="what", required=True)
    for f in (notes, setup, compare, simulate, selfcheck):
        subs.add_parser(f.__name__).set_defaults(run=f)
    for f in (probe, launch):
        one = subs.add_parser(f.__name__)
        for name in ("--work", "--modules", "--hide"):
            one.add_argument(name, required=True)
        one.add_argument("--timeout", type=int, default=1800)
        if f is launch:
            one.add_argument("--group", type=int, required=True, choices=(1, 2)), one.add_argument("--at-once", type=int, default=4)
        one.set_defaults(run=f)
    one = subs.add_parser("grade")
    one.add_argument("--pristine", required=True), one.add_argument("--modules", required=True)
    one.add_argument("--again", action="store_true"), one.add_argument("--at-once", type=int, default=4)
    one.set_defaults(run=grade)
    one = subs.add_parser("tally")
    one.add_argument("--strict", action="store_true"), one.set_defaults(run=tally)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
