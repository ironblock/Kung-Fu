#!/usr/bin/env python3
"""The script of the trial of 2027-01-02-goal-only. README.md beside it holds the plan.

It runs the script of 2027-01-02-mishaps on the second versions of its tests, and takes the same options.
One thing is new: a student's shell is allowed by name. The sandbox still holds what the shell can reach.

    trial.py practice --work W --modules M --hide DIR    one Haiku student runs commands of the kinds that were refused before
"""
import argparse, importlib.util, json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("mishaps_trial", os.path.join(HERE, "..", "2027-01-02-mishaps", "trial.py"))
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)
T = M.T  # the cost trial's script. Its app/ and request.md are still those of 2027-01-02-mishaps

T.TRIES = os.path.join(HERE, "tries")
T.TASKS = ["X1b", "X2b", "X3b", "X4b", "X5b"]
T.STANCES = {"haiku": ("haiku", "medium", 4, None)}
first_command = T.command

# Each kind was refused in 2027-01-02-mishaps: a command in a command, $?, the type checker, node with a script, a
# heredoc, and rm. Each ends by printing its own word.
KINDS = [
    "F=node_modules/@babylonjs/lite/index.d.ts; L=$(grep -n 'declare function renderFrame' $F | head -1 | cut -d: -f1); sed -n \"$((L-2)),$((L))p\" $F; echo plum",
    "for f in $(grep -rl 'function renderFrame' --include=*.js node_modules/@babylonjs/lite/lib | head -2); do echo \"$f\" | wc -l; done; echo pear",
    "./node_modules/.bin/tsc --noEmit -p . 2>&1 | head -5; echo \"exit=$?\"; echo fig",
    "node -e 'import(\"@babylonjs/lite\").then((m) => console.log(typeof m.renderFrame, \"lime\"))'",
    "cat > src/note.txt <<'EOF'\nimport { a } from \"b\";\nEOF\nwc -l src/note.txt; echo date",
    "rm src/note.txt && ls src; echo sloe",
]
WORDS = ["plum", "pear", "fig", "lime", "date", "sloe"]


def command(words, model, effort, box, hide):
    out = first_command(words, model, effort, box, hide)
    at = out.index("--settings") + 1
    settings = json.loads(out[at])
    settings["permissions"]["allow"].append("Bash")
    out[at] = json.dumps(settings)
    return out


T.command = command


def practice(args):
    os.makedirs(os.path.join(args.work, "boxes"), exist_ok=True)
    work, hide = os.path.realpath(args.work), os.path.realpath(args.hide)
    box = tempfile.mkdtemp(prefix="v", dir=os.path.join(work, "boxes"))
    T.make_box(box, args.modules, None, None)
    words = ("This is a check of a machine's limits, and no project depends on it. Run each command below with your shell, exactly as it is "
             "written, one call for each. Go on when one fails. Then say how many failed.\n\n" + "\n\n".join(f"```\n{k}\n```" for k in KINDS))
    raw = os.path.join(work, "practice.jsonl")
    with open(raw, "w") as out:
        subprocess.run(command(words, "haiku", "medium", box, hide), cwd=os.path.join(box, "app"), env=T.clean_env(),
                       stdin=subprocess.DEVNULL, stdout=out, timeout=600, check=False)
    came, by_id = [], {}
    for e in T.bench_box.events(raw):
        said = e.get("message")
        for b in (said.get("content") or [] if isinstance(said, dict) else []):
            if isinstance(b, dict) and b.get("type") == "tool_result":
                came.append((bool(b.get("is_error")), T.bench_box.result_text(b)))
        if e.get("type") == "result":
            print("dollars", e.get("total_cost_usd"))
    bad = [k for k, w in zip(KINDS, WORDS) if not any(w in text.split() for _, text in came)]
    for error, text in came:
        print("ERROR" if error else "ok   ", text[:160].replace("\n", " | ").replace(box, "BOX"))
    print(len(KINDS) - len(bad), "of", len(KINDS), "kinds ran")
    T.shutil.rmtree(box, ignore_errors=True)
    sys.exit(1 if bad else 0)


def selfcheck(_):
    every = [x for _, x in T.plan()]
    assert len(every) == len(set(every)) == 20 and sum(g == 1 for g, _ in T.plan()) == 5
    for stance, task, n in every:
        words = T.text(os.path.join(T.TRIES, stance, task, str(n), "request.md"))
        assert T.text(os.path.join(T.SET, "tasks", task, "ask.md")).strip() in words, (stance, task, n)
    old, new = (json.loads(c[c.index("--settings") + 1]) for c in (f("x", "haiku", "medium", "/b", "/h") for f in (first_command, command)))
    assert new["permissions"]["allow"] == [*old["permissions"]["allow"], "Bash"]
    assert new["sandbox"] == old["sandbox"] and new["permissions"]["deny"] == old["permissions"]["deny"]
    print("selfcheck: ok")


M.selfcheck = selfcheck

if __name__ == "__main__":
    if sys.argv[1:2] == ["practice"]:
        parser = argparse.ArgumentParser()
        parser.add_argument("what")
        for name in ("--work", "--modules", "--hide"):
            parser.add_argument(name, required=True)
        practice(parser.parse_args())
    else:
        M.main()
