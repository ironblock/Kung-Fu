#!/usr/bin/env python3
"""Keep every finished attempt of one bout, when the students were subagents of Claude Code.

Usage: claude_code.py <bout> --records DIR --work WORK [--wait SECONDS] [--need N]
                      [--model-starts PREFIX] [--model-as WORDS] [--remove-work]

`keep.py` keeps one attempt from one record. A bout has many attempts, and Claude Code
names a subagent's record by an id that says nothing of the attempt. This finds each
attempt's record by what the student was sent: the record whose first message is the
attempt's `request.md`, word for word. When a request was sent twice, the latest
record is taken.

`--records` is the directory where Claude Code keeps the records of a session's
subagents: `agent-<id>.jsonl`, with `agent-<id>.meta.json` beside each.

In order, this:

  waits, with `--wait`, until `--need` more students have finished, or all of them
  reads which model each finished record names. With `--model-starts`, a record
    that names another model stops everything, and nothing is kept
  keeps each finished attempt through `keep.py`, which holds the rules for keeping
  prints each sign that a student left its directory, and each student that
    changed the code
  removes, with `--remove-work`, the directory of each student it has just kept:
    it holds an answer to a task that later students get

`--work` takes WORK, the path of the work directory that was given to
`setup.py`. Each `setup.json` is a file in this repository, and a commit may
have changed it. So `keep.py` and this program check each path in a `setup.json`
before they use it. (Added 2026-12-11 by Claude Opus 5.5.)

The check passes only when `work` in `setup.json` is exactly the path that
`setup.py` gives the attempt inside WORK. Before the comparison, the check follows
any symbolic link in the path. The file that `calls` in `setup.json` names must
be that path with `.calls.jsonl` added.

When a path fails the check, `keep.py` keeps nothing of the attempt, and prints a
line that names that path. This program then removes nothing of that attempt.

`--model-as` is passed on to `keep.py`: these words are written where a record
names the model. Check the names with `--model-starts` before you hide them.

Another harness needs a program of its own in this one's place.
"""
import argparse, collections, glob, json, os, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from keep import made_there  # noqa: E402  whether a path is what setup.py makes for a try
RUNS = os.environ.get("KUNG_FU_RUNS") or os.path.join(os.path.dirname(HERE), "runs")  # bench/runs until the move, 2026-12-01
_seen = {}


def look(path):
    """(the first thing the student was sent, whether it has finished, the models the record names)."""
    size = os.path.getsize(path)
    if _seen.get(path, (None,))[0] == size:
        return _seen[path][1]
    first, done, models = None, False, set()
    for raw in open(path, encoding="utf-8"):
        try:
            entry = json.loads(raw)
        except ValueError:
            continue
        message = entry.get("message") or {}
        if entry.get("type") == "user" and first is None:
            content = message.get("content")
            first = content if isinstance(content, str) else next(
                (b.get("text") for b in content or [] if isinstance(b, dict) and b.get("type") == "text"), "")
        if entry.get("type") == "assistant":
            if message.get("model"):
                models.add(message["model"])
            done = done or any(isinstance(b, dict) and b.get("type") == "tool_use" and b.get("name") == "SubagentHandback"
                               for b in message.get("content") or [])
    try:
        done = done or json.load(open(path[:-len(".jsonl")] + ".meta.json")).get("finished") is True
    except (OSError, ValueError):
        pass
    _seen[path] = (size, ((first or "").strip(), done, sorted(models)))
    return _seen[path][1]


def waiting(run):
    """The attempts of a bout that are set up and not kept: request -> the attempt's directory in this repository."""
    out = {}
    for setup in sorted(glob.glob(os.path.join(RUNS, run, "*", "*", "v*", "setup.json"))):
        kept = os.path.dirname(setup)
        if not os.path.exists(os.path.join(kept, "record.json")):
            out[open(os.path.join(kept, "request.md"), encoding="utf-8").read().strip()] = kept
    return out


def finished(records, wanted):
    """request -> the latest finished record that was sent it."""
    found = {}
    for path in sorted(glob.glob(os.path.join(records, "agent-*.jsonl")), key=os.path.getmtime):
        first, done, _ = look(path)
        if done and first in wanted:
            found[first] = path
    return found


def main():
    parser = argparse.ArgumentParser(description="Keep every finished attempt of one bout of Claude Code subagents.")
    parser.add_argument("run", metavar="BOUT")
    parser.add_argument("--records", required=True, help="where Claude Code keeps the subagents' records")
    parser.add_argument("--wait", type=float, default=0, metavar="SECONDS", help="wait this long for students to finish")
    parser.add_argument("--need", type=int, metavar="N", help="with --wait: stop waiting once N have finished")
    parser.add_argument("--model-starts", metavar="PREFIX", help="every finished record must name a model that starts so")
    parser.add_argument("--model-as", metavar="WORDS", help="write these words in place of the model's name")
    parser.add_argument("--work", required=True, help="the work directory that was given to setup.py")
    parser.add_argument("--remove-work", action="store_true", help="remove the directory of each student just kept")
    args = parser.parse_args()

    root = os.path.realpath(args.work)
    wanted = waiting(args.run)
    if not wanted and not glob.glob(os.path.join(RUNS, args.run, "*", "*", "v*", "setup.json")):
        sys.exit(f"claude_code.py: the bout `{args.run}` has no attempt set up")
    started = time.time()
    while True:
        found = finished(args.records, wanted)
        if len(found) >= (args.need or len(wanted)) or time.time() - started >= args.wait:
            break
        time.sleep(5)
    print(f"{len(found)} of {len(wanted)} tries that are not kept have a subject that has finished")

    named = collections.Counter(tuple(look(path)[2]) for path in found.values())
    print("the models the finished records name:", {", ".join(k) or "(none)": n for k, n in named.items()})
    if args.model_starts:
        other = [wanted[request] for request, path in found.items()
                 if not look(path)[2] or any(not m.startswith(args.model_starts) for m in look(path)[2])]
        if other:
            sys.exit("claude_code.py: these attempts were not run by a model that starts with"
                     f" `{args.model_starts}`. Nothing was kept.\n  " + "\n  ".join(other))

    kept = 0
    for request, path in found.items():
        where = wanted[request]
        setup = json.load(open(os.path.join(where, "setup.json"), encoding="utf-8"))
        # The try is named by its place under runs/, not by what its setup.json says. (Changed 2026-12-11 by
        # Claude Opus 5.5.)
        arm, task, leaf = os.path.relpath(where, os.path.join(RUNS, args.run)).split(os.sep)
        tag = f"{arm} {task} {leaf}"
        command = [sys.executable, os.path.join(HERE, "keep.py"), args.run, arm, task,
                   "--variant", leaf[1:], "--claude-code", path, "--work", args.work]
        if args.model_as:
            command += ["--model-as", args.model_as]
        ran = subprocess.run(command, capture_output=True, text=True)
        if ran.returncode:
            print(f"{tag}: not kept. {(ran.stdout + ran.stderr).strip()}")
            continue
        kept += 1
        record = json.load(open(os.path.join(where, "record.json"), encoding="utf-8"))
        for sign in record.get("outside") or []:
            print(f"{tag}: a sign that the subject left its directory: {sign['place']} ({sign['tool']})")
        if record.get("code_unchanged") is False:
            print(f"{tag}: the subject changed the code under src")
        if args.remove_work:
            # A setup.json is kept in this repository, so it may have been changed. Remove only what setup.py
            # makes for this try in the work directory it was given. (Added 2026-12-11 by Claude Opus 5.5.)
            made = os.path.join(root, os.path.relpath(where, RUNS))
            refused = f"{tag}: not removed, because it is not what setup.py makes for this try in {root}:"
            if made_there(setup["work"], made, root):
                shutil.rmtree(made, ignore_errors=True)
            else:
                print(refused, setup["work"])
            if setup.get("calls"):
                if not made_there(setup["calls"], made + ".calls.jsonl", root):
                    print(refused, setup["calls"])
                elif os.path.isfile(made + ".calls.jsonl"):
                    os.remove(made + ".calls.jsonl")
    left = len(waiting(args.run))
    print(f"{args.run}: {kept} kept now, {left} not kept yet")


if __name__ == "__main__":
    main()
