#!/usr/bin/env python3
"""Make ready one attempt of one student on one task.

Usage: setup.py <ast-grep binary> <work directory> <bout> <stance> <kata> [--set NAME]
                [--variant N] [--closed] [--material FILE ...] [--student KIND] [--again]

One student gets one task. So each task has a cost of its own. One attempt at a task
uses one variant of it: `build.py` makes the variants.

This writes two things.

In the work directory, which is outside this repository, a directory for the
student: `task.md`, and unless `--closed` is given, the code under `src` and
`bin/ast-grep`. That `ast-grep` writes down every call the student makes, and then
runs the real program. Code that the student pipes in for `--stdin` is written
down with the call. Any `--material` file is copied in beside `task.md`.

In this repository, under `runs/<run>/<arm>/<task>/v<N>/`: `request.md`, the words
to send to the student, made before any student sees them, and `task.md`, the task
as the student will read it. `setup.json` says where the student's directory is and
what was put in it, with the SHA-256 sum of each `--material` file.

`--student` names the kind of student the attempt is for, as the harness names it:
`bench-subject` has a shell and its files, `bench-subject-closed` can read and
write files and no more. Both are defined in `.claude/agents` of this repository.
`keep.py` then keeps the attempt only from a student of that kind.

The binary is asked its version, and the student is told that version, in the
task and in the request; `setup.json` keeps it too. When it is not the version
`versions.py` names, the one the bench is checked with, this says so and goes on.
A binary that cannot be run, or that does not answer as ast-grep does, stops this
before anything is made. (Added 2026-12-01.)

`--again` is for an attempt whose student stopped before it finished, as when a harness
runs out of usage. It empties the student's directory and makes it anew. It does
this only for an attempt that has not been kept, and only when the request and the task
come out the same, word for word, as the ones on file; otherwise it changes nothing.

Run `build.py` first: the code a student sees is `built/<set>/<N>/clean`. With no
set named, the task is one of the pilot's.
"""
import argparse, hashlib, json, os, re, shutil, stat, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import oldflags  # noqa: E402
import sets  # noqa: E402
import versions  # noqa: E402  the ast-grep version, in one place (added 2026-12-01)
# Where runs are kept. The self-check keeps its own somewhere else.
RUNS = os.environ.get("KUNG_FU_RUNS") or os.path.join(os.path.dirname(HERE), "runs")  # bench/runs until the move, 2026-12-01

WRAPPER = '''#!/usr/bin/env python3
# Every call is written down. Then the real program runs, and its answer is passed on.
import json, os, subprocess, sys, time
started = time.time()
# Code that is piped in for --stdin is written down with the call, and then passed on as it came.
piped = None
if "--stdin" in sys.argv[1:] and sys.stdin is not None and not sys.stdin.isatty():
    piped = sys.stdin.buffer.read()
status = subprocess.run([{real!r}] + sys.argv[1:], input=piped).returncode
call = {{"at": started, "took": time.time() - started, "cwd": os.getcwd(), "argv": sys.argv[1:], "status": status}}
if piped is not None:
    call["stdin"] = piped.decode("utf-8", "replace")
with open({log!r}, "a") as log:
    log.write(json.dumps(call) + "\\n")
sys.exit(status)
'''

TASK = '''# Task

Write one `ast-grep` command. {code}

Rules for the answer:

- {form}
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep {version}, from the directory that contains `src`.
- {graded}

The task:

{task}
'''

OPEN = '''Work only in the directory {dir}

It contains task.md, a directory src with the code the task is about, and bin/ast-grep (ast-grep {version}).{material} Put bin on your PATH:

export PATH={dir}/bin:$PATH

A shell call may not keep what an earlier one set. If ast-grep is not found, put bin on your PATH again in that call.

Read task.md. You may read the code under src and run ast-grep as often as you like, from that directory. Do not read or write any file outside that directory, and do not use the network. If you need a file of your own, make it in that directory. Do not change anything under src.

Write your answer to answer.txt in that directory, in the form task.md describes.

When you are done, report back in this exact structure and nothing else:
A. One sentence, in your own words: what the task asks you to find.
B. One word for how sure you are of your answer: sure, unsure, or guess.
'''

CLOSED = '''Work only in the directory {dir}

It contains {files}. Read {them}. Then write your answer to answer.txt in that same directory, in the form task.md describes.

Conditions:
- You cannot run ast-grep. It is not installed for you. Do not try to install it, do not search the machine for it, and do not use the network.
- You cannot see the code either. The `src` that the task speaks of is not in that directory: write the command from the task alone.
- Do not read or write any file outside that directory.
- Answer from what you know and from the files in that directory.
- Write the file once. Do not revise it after writing.

When you are done, report back in this exact structure and nothing else:
A. One sentence, in your own words: what the task asks you to find.
B. One word for how sure you are of your answer: sure, unsure, or guess.
'''


def make_parser():
    parser = argparse.ArgumentParser(description="Make ready one attempt of one student on one kata.")
    parser.add_argument("binary", help="the real ast-grep program")
    parser.add_argument("work", help="a directory outside this repository, for the student's files")
    parser.add_argument("run", metavar="BOUT", help="the bout's place under `runs/`, such as ast-grep/USE/2026-11-11-first or _bench/2026-11-11-check")
    parser.add_argument("arm", metavar="STANCE", help="a name for what the student is given, such as none")
    parser.add_argument("task", metavar="KATA", help="a kata of the set, such as T08")
    parser.add_argument("--set", default="pilot", help="which set of katas: the pilot's, with none named")
    parser.add_argument("--variant", type=int, default=0, help="which variant of the kata: 0 is the pilot's own")
    parser.add_argument("--closed", action="store_true", help="no code and no tool: the student only writes")
    parser.add_argument("--material", nargs="*", default=[], help="files to put beside task.md")
    parser.add_argument("--again", action="store_true",
                        help="make the student's directory anew, for an attempt that was set up and never kept")
    parser.add_argument("--student", dest="subject", metavar="KIND",
                        help="the kind of student this attempt is for, as the harness names it: keep.py keeps no other")
    return parser


def main():
    args = make_parser().parse_args(oldflags.rename(sys.argv[1:]))

    # A run is named by where it sits under runs/, its target and area and its own name, as
    # `ast-grep/USE/2026-11-11-first`, or `_bench/2026-11-11-check`. (Changed 2026-12-01, by the move to
    # discs: a run was one word.) Each part is a word, so no part is `..` and the run stays under runs/.
    parts = args.run.split("/")
    for word in parts + [args.arm]:
        if not re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9._-]*", word):
            sys.exit(f"setup.py: `{word}` should be letters, digits, `.`, `_` and `-`, and not begin with `.` or `-`")
    if not ((len(parts) == 2 and parts[0] in ("_bench", "_across")) or (len(parts) == 3 and not parts[0].startswith("_"))):
        sys.exit(f"setup.py: `{args.run}` is not a run's place under runs/: give `<target>/<area>/<run>`, "
                 "as `ast-grep/USE/2026-11-11-first`, or `_bench/<run>` or `_across/<run>`")
    built = sets.built(args.set, args.variant)
    try:
        all_tasks = json.load(open(os.path.join(built, "tasks.json"), encoding="utf-8"))
    except OSError:
        sys.exit(f"setup.py: variant {args.variant} of `{args.set}` is not built. Run build.py first.")
    if args.task not in all_tasks:
        sys.exit(f"setup.py: `{args.set}` has no task `{args.task}`")
    clean = os.path.join(sets.clean(args.set, args.variant, args.task), "src")
    leaf = f"v{args.variant}"

    kept = os.path.join(RUNS, args.run, args.arm, args.task, leaf)
    work = os.path.join(os.path.abspath(args.work), args.run, args.arm, args.task, leaf)
    log = work + ".calls.jsonl"

    # Everything the subject will read is worked out before anything is made, so that a binary that cannot
    # be run, or a request made anew that differs, leaves nothing behind. The version told is read from the
    # very file the wrapper runs. (Reordered 2026-12-01, after a review of ironblock/Kung-Fu#13.)
    binary = os.path.abspath(args.binary)
    version = versions.ast_grep_version(binary)
    if version != versions.AST_GREP:
        print(f"setup.py: note: the binary is ast-grep {version}; the bench is checked with {versions.AST_GREP}",
              file=sys.stderr)
    told = sets.about(args.set)
    task_words = TASK.format(task=all_tasks[args.task], code=told["code"], form=told["form"], graded=told["graded"],
                             version=version)
    names, sums = [], {}
    for path in args.material:
        names.append(os.path.basename(path))
        # Which text the subject was handed: a guide may be pinned more than once.
        sums[names[-1]] = hashlib.sha256(open(path, "rb").read()).hexdigest()
    material = ""
    if names:
        listed = names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]
        material = f" It also contains {listed}: read {'it' if len(names) == 1 else 'them'} too."
    if args.closed:
        every = ["task.md"] + names
        files = every[0] if len(every) == 1 else ", ".join(every[:-1]) + " and " + every[-1]
        them = {1: "it", 2: "both", 3: "all three"}.get(len(every), "all of them")
        request = CLOSED.format(dir=work, files=files, them=them)
    else:
        request = OPEN.format(dir=work, material=material, version=version)

    if args.again:
        if os.path.exists(os.path.join(kept, "record.json")):
            sys.exit(f"setup.py: {kept} is kept. A kept try is not made anew.")
        try:
            before = open(os.path.join(kept, "request.md"), encoding="utf-8").read()
        except OSError:
            sys.exit(f"setup.py: {kept} holds no request, so there is nothing to make anew.")
        try:
            before_task = open(os.path.join(kept, "task.md"), encoding="utf-8").read()
        except OSError:
            before_task = None
        if request != before or (before_task is not None and task_words != before_task):
            sys.exit("setup.py: made anew, the request or the task would not be the one on file. "
                     "Nothing was changed.")
        shutil.rmtree(work, ignore_errors=True)
        if os.path.exists(log):
            os.remove(log)
    elif os.path.exists(os.path.join(kept, "request.md")):
        sys.exit(f"setup.py: {kept} already holds a request. A try is set up once.")
    if os.path.exists(work):
        sys.exit(f"setup.py: {work} is already there")

    os.makedirs(work)
    os.makedirs(kept, exist_ok=True)
    with open(os.path.join(work, "task.md"), "w", encoding="utf-8") as f:
        f.write(task_words)
    for path, name in zip(args.material, names):
        shutil.copyfile(path, os.path.join(work, name))
    if not args.closed:
        shutil.copytree(clean, os.path.join(work, "src"))
        os.makedirs(os.path.join(work, "bin"))
        wrapper = os.path.join(work, "bin", "ast-grep")
        with open(wrapper, "w", encoding="utf-8") as f:
            f.write(WRAPPER.format(real=binary, log=log))
        os.chmod(wrapper, os.stat(wrapper).st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    with open(os.path.join(kept, "request.md"), "w", encoding="utf-8") as f:
        f.write(request)
    with open(os.path.join(kept, "task.md"), "w", encoding="utf-8") as f:
        f.write(task_words)
    with open(os.path.join(kept, "setup.json"), "w", encoding="utf-8") as f:
        json.dump({"run": args.run, "arm": args.arm, "set": args.set, "task": args.task, "variant": args.variant,
                   "closed": args.closed, "subject": args.subject,
                   "work": work, "calls": None if args.closed else log, "material": names,
                   **({"sums": sums} if sums else {}), "ast-grep": version}, f, indent=1)
        f.write("\n")
    print(f"The subject's directory: {work}")
    print(f"The request to send:     {os.path.join(kept, 'request.md')}")


if __name__ == "__main__":
    main()
