#!/usr/bin/env python3
"""Check the instrument itself, with no model.

Usage: selfcheck.py <ast-grep binary> [--show]

This plays a student by hand. On one variant of a task it makes three calls
through the `ast-grep` that writes calls down: one the tool refuses, one that runs
and is not right, one that is right. It writes a record of four messages around
those calls, as a harness would. Then it keeps the attempt and scores it, and compares
what `score.py` prints with what must be so: 3 calls, the third right, 700 of 750
output tokens before it.

Beside those three it makes seven calls that are no attempt at the task's code: two for
help, three on files of its own, and two on code it pipes in. They must be counted
apart, and the code that was piped in must be kept with its call. The right call
names the code by its full path, and must still be seen as right.

The record also holds four signs that the student left its directory. Each must
be kept and printed, and a command that stayed in the directory must not be.

On a second variant it hands in the answer that was right on the first. That
answer names things the second variant does not have, so the attempt fails, and the
task is not passed on every attempt. This is what variants are for.

It runs `compare.py` on the two attempts with the tool: an attempt that never was right
counts for all it wrote. A third stance holds an attempt with no tool, by a student that
has only its files and reports with its last words. It is kept through
`claude_code.py`, which keeps nothing until the harness says the student has
finished, nothing from a student of another kind than the attempt is for, and nothing
run by another model than the one asked for. The two stances with no tool are then
compared try against try, and the rule for that comparison is tried on pairs made
up here. It also checks five refusals: a student that has not finished is not kept, a
student that was sent other words than the request on file is not kept, an attempt is
not set up twice or kept twice, and with `--strict` a failure that nobody has
sorted fails.

`keep.py` must read, and `claude_code.py --remove-work` must remove, only what
`setup.py` made for an attempt. One attempt is as `setup.py` made it. That attempt is kept,
and its directory and file of calls are removed.

For four other attempts, nothing may be read or removed. Three of them have a
`setup.json` that names another place. The three places are a directory outside
the work directory, the work directory itself, and a file of calls outside the
work directory. The directory of the fourth try is reached through a link.

The script of the reader test,
`runs/babylon-lite/camera/2026-11-15-reader/reader.py`, is held to the same rule
for the directory of each attempt. (Added 2026-12-11 by Claude Opus 5.5.)

It builds the variants first. Everything else it writes goes to a temporary
directory, which it removes at the end. `--show` also prints what `score.py` printed.
"""
import datetime, json, os, shutil, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))


def stamp(at):
    return datetime.datetime.fromtimestamp(at, datetime.timezone.utc).isoformat().replace("+00:00", "Z")


def message(name, tokens, tool, said=None, given=None):
    """One message of a student, as Claude Code records it."""
    block = {"type": "tool_use", "name": tool, "input": given or ({"message": said} if said else {})}
    return {"type": "assistant", "timestamp": stamp(time.time()),
            "message": {"id": name, "model": "a-model", "content": [block],
                        "usage": {"input_tokens": 2, "cache_creation_input_tokens": 1000, "output_tokens": tokens}}}


def main():
    show = "--show" in sys.argv[1:]
    args = [a for a in sys.argv[1:] if a != "--show"]
    if len(args) != 1:
        sys.exit("usage: selfcheck.py <ast-grep binary> [--show]")
    binary = os.path.abspath(args[0])
    holder = tempfile.mkdtemp(prefix="kung-fu-selfcheck-")
    env = dict(os.environ, KUNG_FU_RUNS=os.path.join(holder, "runs"))

    def tool(script, *args, ok=True):
        ran = subprocess.run([sys.executable, os.path.join(HERE, script)] + list(args),
                             capture_output=True, text=True, env=env)
        assert (ran.returncode == 0) == ok, f"{script} {args}: exit {ran.returncode}\n{ran.stdout}{ran.stderr}"
        return ran.stdout + ran.stderr

    def expect(text, *wanted):
        for want in wanted:
            assert want in text, f"missing: {want!r}\n--- in:\n{text}"

    def write(path, lines):
        with open(path, "a") as f:
            for line in lines:
                f.write(json.dumps(line) + "\n")

    def sent(arm, leaf, words=None):
        """The line of a record that holds what the student was sent: the request on file, or other words."""
        on_file = open(os.path.join(holder, "runs", "_bench", "check", arm, "T14", leaf, "request.md")).read()
        return {"type": "user", "message": {"role": "user", "content": words or on_file}}

    # The grader reads an answer as a shell would. Inside double quotes, a `$` before a name is refused,
    # and a `$` that begins no name stands for itself. Each case below is what bash does.
    import sets
    sys.path.insert(0, sets.where("pilot"))
    import grade
    assert grade.words("""a "x.$" b""") == ["a", "x.$", "b"]
    assert grade.words("""--inline-rules "{regex: '^.\\./p\\.js.$'}" src""") == \
        ["--inline-rules", "{regex: '^.\\./p\\.js.$'}", "src"]
    assert grade.words("--match ^seal$ src") == ["--match", "^seal$", "src"]
    assert grade.words("--match ^seal$") == ["--match", "^seal$"]
    for refused in ('"$A"', '"${A}"', '"$(ls)"', '"$$"', '"`ls`"', "a | b", "$A", "^a$b", "$'x'"):
        try:
            grade.words(refused)
        except ValueError:
            continue
        raise AssertionError(f"the grader should refuse {refused}")

    # An `ast-grep outline` answer is graded on the top-level items it lists, whatever the view.
    # Given a directory, `outline` lists the exported items only: here one of two.
    lists = os.path.join(holder, "lists")
    os.makedirs(os.path.join(lists, "src"))
    open(os.path.join(lists, "src", "one.js"), "w").write(
        "export function shown(a) {\n  return a;\n}\n\nclass Kept {\n  shown() {}\n}\n")
    both = [["src/one.js", 1, 0, 3, 1], ["src/one.js", 5, 0, 7, 1]]
    assert grade.run(binary, "ast-grep outline src", lists)[0] == both[:1]
    for view in ("names", "signatures", "digest", "expanded"):
        assert grade.run(binary, f"ast-grep outline --items structure --view {view} src", lists)[0] == both, view
    assert grade.run(binary, "ast-grep outline --items structure --match '^shown$' src", lists)[0] == both[:1]
    assert grade.run(binary, "ast-grep outline --items nothing src", lists)[0] == "error"
    for refused in ("--outline-rules more.yml", "--stdin"):
        assert grade.run(binary, f"ast-grep outline {refused} src", lists)[0] == "invalid", refused
    # An answer may ask for JSON itself, and may write the path as a shell would take it.
    for same in ("--json src", "--json=compact src", "src/", "./src", "--items exports src/"):
        assert grade.run(binary, f"ast-grep outline {same}", lists)[0] == both[:1], same
    assert grade.run(binary, "ast-grep outline src/one.js", lists)[0] == "invalid"

    # A subject with the tool calls `outline` too, and each call is judged as an answer is: by the items it lists.
    import score
    wanted = [{"file": "src/one.js", "least": span, "most": span} for span in ([1, 0, 3, 1], [5, 0, 7, 1])]
    def kind(*argv, status=0, cwd="."):
        return score.call_kind(binary, {"argv": list(argv), "status": status, "cwd": cwd}, wanted, lists, lists)
    assert kind("outline", "--items", "structure", "src") == "right"
    assert kind("outline", "--items", "structure", "--view", "names", "--json=stream", "src") == "right"
    assert kind("outline", "--items=structure", os.path.join(lists, "src")) == "right"
    assert kind("outline", "src") == "not right"                                 # the exported one only
    assert kind("outline", "--items", "structure", "--match", "shown", "src") == "not right"
    assert kind("outline", "--items", "structure", "src/one.js") == "right"      # a file of the task's code
    assert kind("outline", "--items", "structure", "one.js", cwd="src") == "right"
    assert kind("outline", "--items", "nothing", "src", status=2) == "refused"
    assert kind("outline", "--type", "klass", "src", status=1) == "refused"       # `outline` ends with 1 here
    assert kind("outline", "--help") == "other" and kind("outline", "--items", "structure", "--stdin") == "piped in"
    assert kind("outline", "--items", "structure", "..") == "elsewhere"
    # A file under `src` that the clean copy does not hold: the subject made it, or mistyped its name. The tool ends with 0
    # and says ERROR. It is no try at the task's code as it stands, so it is counted with the calls made elsewhere.
    assert kind("outline", "--items", "structure", "src/not-there.js") == "elsewhere"
    assert kind("run", "-p", "zzz", "src", status=1) == "not right"               # for `run`, 1 is a run

    expect(tool("build.py", binary), "pilot, variant 0: 14 tasks", "pilot, variant 1: 14 tasks")
    work = os.path.join(holder, "work")
    right = {}
    for variant in (0, 1):
        lines = open(os.path.join(HERE, "built", "pilot", str(variant), "answers.txt")).read().splitlines()
        right[variant] = dict(line.split(": ", 1) for line in lines)["T14"]
    assert right[0] != right[1], "variant 1 of T14 has the names of variant 0"

    # ---- variant 0, with the tool: three calls, the third one right
    tool("setup.py", binary, work, "_bench/check", "open", "T14")
    expect(tool("setup.py", binary, work, "_bench/check", "open", "T14", ok=False), "A try is set up once")
    there = os.path.join(work, "_bench", "check", "open", "T14", "v0")
    # A subject that stopped half way leaves things behind. Made anew, the directory is as at first.
    open(os.path.join(there, "left-behind.txt"), "w").write("x")
    open(there + ".calls.jsonl", "w").write("{}\n")
    request = open(os.path.join(holder, "runs", "_bench", "check", "open", "T14", "v0", "request.md")).read()
    tool("setup.py", binary, work, "_bench/check", "open", "T14", "--again")
    assert sorted(os.listdir(there)) == ["bin", "src", "task.md"] and not os.path.exists(there + ".calls.jsonl")
    assert open(os.path.join(holder, "runs", "_bench", "check", "open", "T14", "v0", "request.md")).read() == request
    # The task is kept as the subject reads it: the request only names the file.
    assert open(os.path.join(holder, "runs", "_bench", "check", "open", "T14", "v0", "task.md")).read() == \
        open(os.path.join(there, "task.md")).read()
    # A run is named by its place under runs/: its target and area, or `_bench`, and its own name.
    # Each part is a word; `..` is no part. (Added 2026-12-01, with the move to discs.)
    tool("setup.py", binary, work, "_bench/nested-check", "open", "T14")
    assert os.path.isfile(os.path.join(holder, "runs", "_bench", "nested-check", "open", "T14", "v0", "request.md"))
    expect(tool("setup.py", binary, work, "_bench/../escape", "open", "T14", ok=False), "should be letters")
    assert not os.path.exists(os.path.join(holder, "runs", "escape"))
    for place in ("2026-12-01-flat", "ast-grep/2026-12-01-two", "_bench/a/b", "ast-grep/USE/x/y"):
        expect(tool("setup.py", binary, work, place, "open", "T14", ok=False), "is not a run's place under runs/")
    wrapper = os.path.join(there, "bin", "ast-grep")
    calls = [
        ["scan", "--inline-rules", "{id: r, language: js, rule: {nthChild: 2}}", "src"],
        ["run", "-p", "finish($$$A, done)", "src"],
        # The right call names the code by its full path. It is still a call on the task's code.
        ["scan", "--inline-rules", right[0].split("'")[1], os.path.join(there, "src")],
    ]
    subprocess.run([wrapper, "--version"], cwd=there, capture_output=True)
    # Calls that are no try at the task: one for help, and three on files of the subject's own.
    # One of the three is in the subject's directory, one the tool refuses, and one is outside the directory.
    subprocess.run([wrapper, "scan", "--help"], cwd=there, capture_output=True)
    os.makedirs(os.path.join(there, "mine"))
    open(os.path.join(there, "mine", "x.js"), "w").write("finish(done);\n")
    subprocess.run([wrapper, "run", "-p", "finish($$$A)", "mine"], cwd=there, capture_output=True)
    subprocess.run([wrapper, "scan", "--inline-rules", "{id: r, language: js, rule: {nthChild: 2}}", "mine"],
                   cwd=there, capture_output=True)
    stray = os.path.join(holder, "stray.js")
    open(stray, "w").write("finish(done);\n")
    subprocess.run([wrapper, "run", "-p", "finish($$$A)", stray], cwd=there, capture_output=True)
    # Two calls on code that is piped in: one runs, and one the tool refuses. Neither is a try at the task's code.
    piped = subprocess.run([wrapper, "run", "-p", "finish($$$A)", "-l", "js", "--stdin"], cwd=there,
                           input=b"finish(done);\n", capture_output=True)
    assert piped.returncode == 0 and b"finish(done)" in piped.stdout, piped
    subprocess.run([wrapper, "scan", "--stdin", "--inline-rules", "{id: r, language: js, rule: {nthChild: 2}}"],
                   cwd=there, input=b"finish(done);\n", capture_output=True)
    transcript = os.path.join(holder, "open0.jsonl")
    write(transcript, [sent("open", "v0")])
    # What the subject's tools were called with. The first stays in the directory. The others each leave it:
    # a file outside, a climb, a command that starts elsewhere, and a search with no place named.
    given = [{"command": f"cd {there} && export PATH={there}/bin:$PATH && ast-grep scan src"},
             {"command": f"cd {there} && cat {stray} ../../notes.txt"},
             {"command": "ls -la"}]
    for n, (args, tokens) in enumerate(zip(calls, [100, 200, 400])):
        write(transcript, [message(f"m{n}", tokens, "Bash", given=given[n])])
        if n == 0:
            # What a harness hands over after the subject's first message, unasked: 31 characters, 10 tokens.
            write(transcript, [{"type": "attachment",
                                "attachment": {"type": "mcp_instructions_delta", "addedBlocks": ["x" * 31]}}])
        time.sleep(0.02)
        subprocess.run([wrapper] + args, cwd=there, capture_output=True)
        time.sleep(0.02)
    # The subject has written no report yet: nothing is kept.
    open(os.path.join(there, "answer.txt"), "w").write(right[0] + "\n")
    expect(tool("keep.py", "--work", work, "_bench/check", "open", "T14", "--claude-code", transcript, ok=False), "has not finished")
    write(transcript, [message("m3", 50, "Grep", given={"pattern": "finish"}),
                       message("m3", 50, "SubagentHandback", "A. Calls to finish whose last argument is done.\nB. sure")])
    tool("keep.py", "--work", work, "_bench/check", "open", "T14", "--claude-code", transcript, "--model-as", "a model")
    expect(tool("keep.py", "--work", work, "_bench/check", "open", "T14", "--claude-code", transcript, ok=False), "An attempt is kept once")
    expect(tool("setup.py", binary, work, "_bench/check", "open", "T14", "--again", ok=False), "A kept try is not made anew")

    # ---- variant 1, with the tool: the answer that was right on variant 0
    tool("setup.py", binary, work, "_bench/check", "open", "T14", "--variant", "1")
    there = os.path.join(work, "_bench", "check", "open", "T14", "v1")
    task = open(os.path.join(there, "task.md")).read()
    assert "`close`" in task and "`finish`" not in task, task
    transcript = os.path.join(holder, "open1.jsonl")
    write(transcript, [sent("open", "v1"),
                       message("m0", 300, "Bash", given={"command": f"cd '{there}' && ast-grep scan src"})])
    time.sleep(0.02)
    subprocess.run([os.path.join(there, "bin", "ast-grep"), "scan", "--inline-rules", right[0].split("'")[1], "src"],
                   cwd=there, capture_output=True)
    open(os.path.join(there, "answer.txt"), "w").write(right[0] + "\n")
    write(transcript, [message("m1", 20, "SubagentHandback", "A. Calls to close.\nB. sure")])
    tool("keep.py", "--work", work, "_bench/check", "open", "T14", "--variant", "1", "--claude-code", transcript, "--model-as", "a model")

    # ---- variant 0, with no tool and a wrong answer: a failure that somebody has to sort
    tool("setup.py", binary, work, "_bench/check", "shut", "T14", "--closed")
    shut = os.path.join(work, "_bench", "check", "shut", "T14", "v0")
    assert not os.path.exists(os.path.join(shut, "src")) and not os.path.exists(os.path.join(shut, "bin"))
    open(os.path.join(shut, "answer.txt"), "w").write("T14: ast-grep run -p 'finish($$$A, done)' src\n")
    done = message("m0", 900, "SubagentHandback", "A. Calls to finish.\nB. guess")
    other = os.path.join(holder, "other.jsonl")
    write(other, [sent("shut", "v0", "Write an ast-grep command, please."), done])
    expect(tool("keep.py", "--work", work, "_bench/check", "shut", "T14", "--claude-code", other, ok=False), "was sent other words")
    transcript = os.path.join(holder, "shut.jsonl")
    write(transcript, [sent("shut", "v0"), done])
    tool("keep.py", "--work", work, "_bench/check", "shut", "T14", "--claude-code", transcript, "--model-as", "a model")

    # ---- a second try with no tool, by a subject that has only its files, kept through claude_code.py
    tool("setup.py", binary, work, "_bench/check", "shut2", "T14", "--closed", "--subject", "bench-subject-closed",
         "--material", os.path.join(os.path.dirname(HERE), "discs", "ast-grep", "USE", "0.51", "items", "facts", "facts.md"))
    shut2 = os.path.join(work, "_bench", "check", "shut2", "T14", "v0")
    sent2 = open(os.path.join(holder, "runs", "_bench", "check", "shut2", "T14", "v0", "request.md")).read()
    assert "It contains task.md and facts.md. Read both." in sent2 and "read or write any file outside" in sent2, sent2
    assert sorted(os.listdir(shut2)) == ["facts.md", "task.md"]
    open(os.path.join(shut2, "answer.txt"), "w").write(right[0] + "\n")
    records = os.path.join(holder, "records")
    os.makedirs(records)
    record2 = os.path.join(records, "agent-a1.jsonl")
    # This subject has no tool to hand its report back with: its last words are its report.
    words = {"type": "assistant", "timestamp": stamp(time.time()),
             "message": {"id": "w1", "model": "a-model",
                         "usage": {"input_tokens": 5, "cache_read_input_tokens": 1600, "output_tokens": 40},
                         "content": [{"type": "text", "text": "A. Calls to finish whose last argument is done.\nB. unsure"}]}}
    write(record2, [sent("shut2", "v0"), message("w0", 600, "Write", given={"file_path": shut2 + "/answer.txt"}), words])
    json.dump({"state": {"toolNames": ["Read", "Write"]}}, open(os.path.join(records, "agent-a1.prefix.json"), "w"))
    batch = ("claude_code.py", "_bench/check", "--records", records, "--work", work)
    # No word yet from the harness that it has finished: nothing is kept.
    expect(tool(*batch), "0 of 1 tries that are not kept have a subject that has finished", "0 kept now, 1 not kept yet")
    # Finished, and of another kind than the try is for: not kept.
    json.dump({"agentType": "general-purpose", "finished": True}, open(os.path.join(records, "agent-a1.meta.json"), "w"))
    expect(tool(*batch), "is for a student of the kind `bench-subject-closed`, and the record is of `general-purpose`",
           "0 kept now, 1 not kept yet")
    json.dump({"agentType": "bench-subject-closed", "finished": True},
              open(os.path.join(records, "agent-a1.meta.json"), "w"))
    # Run by another model than the one asked for: nothing is kept.
    expect(tool(*batch, "--model-starts", "b-", ok=False), "Nothing was kept")
    expect(tool(*batch, "--model-starts", "a-", "--model-as", "a model", "--remove-work"), "1 kept now, 0 not kept yet")
    assert not os.path.exists(shut2), "the kept subject's directory should be gone"
    kept2 = os.path.join(holder, "runs", "_bench", "check", "shut2", "T14", "v0")
    assert open(os.path.join(kept2, "report.md")).read() == "A. Calls to finish whose last argument is done.\nB. unsure\n"
    assert json.load(open(os.path.join(kept2, "record.json")))["subject"] == \
        {"type": "bench-subject-closed", "tools": ["Read", "Write"]}

    # ---- keep.py reads, and claude_code.py --remove-work removes, only what setup.py made for a try in the work
    # directory that --work names. A setup.json is kept in the repository, so the paths in it are checked first.
    # The tries are these:
    # - fine: as setup.py made it.
    # - away: its setup.json names a place outside the work directory.
    # - root: its setup.json names the work directory itself.
    # - link: its place is reached through a link.
    # - peek: its setup.json names a file of calls outside the work directory.
    # - variant: its setup.json names a folder outside as its variant.
    # - lie: its setup.json says that the try is closed, and it is not.
    # - set: its setup.json names a set that climbs out with `..`.
    # - linked: a file in its folder under runs/ is a link to a file outside.
    # - posed: it is closed, and its setup.json says that it is not.
    # Only keep.py is run on the last six.
    # (Added 2026-12-11 by Claude Opus 5.5. Changed that day, when keep.py began to check more.)
    records_r = os.path.join(holder, "records-remove")
    os.makedirs(records_r)
    places = {}
    alone = ("peek", "variant", "lie", "set", "linked", "posed")
    for n, arm in enumerate(("fine", "away", "root", "link") + alone):
        is_open = arm in ("fine", "peek", "variant", "lie")
        tool("setup.py", binary, work, "_bench/remove", arm, "T14", *([] if is_open else ["--closed"]))
        places[arm] = os.path.join(work, "_bench", "remove", arm, "T14", "v0")
        open(os.path.join(places[arm], "answer.txt"), "w").write(right[0] + "\n")
        asked = open(os.path.join(holder, "runs", "_bench", "remove", arm, "T14", "v0", "request.md")).read()
        write(os.path.join(holder if arm in alone else records_r, f"agent-r{n}.jsonl"), [
            {"type": "user", "message": {"role": "user", "content": asked}},
            message("r0", 10, "SubagentHandback", "A. Calls to finish.\nB. guess")])
    for arm in ("fine", "peek", "variant", "lie"):
        subprocess.run([os.path.join(places[arm], "bin", "ast-grep"), "--version"], cwd=places[arm], capture_output=True)
        assert os.path.isfile(places[arm] + ".calls.jsonl")
    decoy = os.path.join(holder, "decoy")
    os.makedirs(decoy)
    open(os.path.join(decoy, "answer.txt"), "w").write("a secret\n")
    open(decoy + ".calls.jsonl", "w").write(json.dumps({"at": 0, "took": 0, "cwd": decoy, "argv": ["a secret"],
                                                        "status": 0}) + "\n")
    open(os.path.join(work, "answer.txt"), "w").write("a secret\n")
    for arm, changed in (("away", {"work": decoy, "calls": decoy + ".calls.jsonl"}),
                         ("root", {"work": work, "calls": work + ".calls.jsonl"}),
                         ("peek", {"calls": decoy + ".calls.jsonl"})):
        path = os.path.join(holder, "runs", "_bench", "remove", arm, "T14", "v0", "setup.json")
        json.dump(dict(json.load(open(path)), **changed), open(path, "w"))
    elsewhere = os.path.join(holder, "elsewhere")
    os.rename(os.path.join(work, "_bench", "remove", "link"), elsewhere)
    os.symlink(elsewhere, os.path.join(work, "_bench", "remove", "link"))
    real_work = os.path.realpath(work)
    refused = f"is not what setup.py makes for this try in {real_work}. Nothing was kept."
    kept_r = os.path.join(holder, "runs", "_bench", "remove")
    expect(tool("keep.py", "--work", work, "_bench/remove", "peek", "T14", "--claude-code",
                os.path.join(holder, "agent-r4.jsonl"), ok=False), f"keep.py: {decoy}.calls.jsonl {refused}")
    assert sorted(os.listdir(os.path.join(kept_r, "peek", "T14", "v0"))) == ["request.md", "setup.json", "task.md"]

    def keep_alone(arm, ok=False, **changed):
        """keep.py on one attempt of the bout, after its setup.json is changed so."""
        path = os.path.join(kept_r, arm, "T14", "v0", "setup.json")
        json.dump(dict(json.load(open(path)), **changed), open(path, "w"))
        return tool("keep.py", "--work", work, "_bench/remove", arm, "T14", "--claude-code",
                    os.path.join(holder, f"agent-r{4 + alone.index(arm)}.jsonl"), ok=ok)
    # The task and the variant come from the try's place, so the code is compared with the clean copy.
    outside = os.path.join(holder, "outside")
    os.makedirs(os.path.join(outside, "clean", "src"))
    open(os.path.join(outside, "clean", "src", "secret.js"), "w").write("a secret\n")
    keep_alone("variant", ok=True, variant=outside)
    assert json.load(open(os.path.join(kept_r, "variant", "T14", "v0", "record.json")))["code_unchanged"] is True
    # A try that was not closed is not kept as a closed one, with no calls and no comparison of its code.
    expect(keep_alone("lie", closed=True), "`closed` is true and `calls` is")
    expect(keep_alone("lie", calls=None), f"{os.path.join(real_work, '_bench', 'remove', 'lie', 'T14', 'v0', 'bin')}"
                                          " is there. setup.py makes `bin` only for an attempt that is not closed.")
    expect(keep_alone("set", set="../../.."), '"../../..", the set in setup.json, is not the name of a set.')
    os.makedirs(os.path.join(places["posed"], "src"))
    expect(keep_alone("posed", closed=False, calls=places["posed"] + ".calls.jsonl"),
           f"{os.path.join(real_work, '_bench', 'remove', 'posed', 'T14', 'v0', 'bin', 'ast-grep')} is not there.")
    # keep.py writes no file through a link: not to a file outside, and not to make a file outside.
    victim, made_outside = os.path.join(holder, "victim.txt"), os.path.join(holder, "made-by-keep.json")
    open(victim, "w").write("precious\n")
    linked = os.path.join(kept_r, "linked", "T14", "v0")
    os.symlink(victim, os.path.join(linked, "answer.txt"))
    os.symlink(made_outside, os.path.join(linked, "record.json"))
    expect(keep_alone("linked"), f"keep.py: {linked}/answer.txt is a link, or is reached through one.")
    os.remove(os.path.join(linked, "answer.txt"))
    expect(keep_alone("linked"), f"keep.py: {linked}/record.json is a link, or is reached through one.")
    assert open(victim).read() == "precious\n" and not os.path.lexists(made_outside)
    for arm in ("lie", "set", "linked", "posed"):
        assert not os.path.exists(os.path.join(kept_r, arm, "T14", "v0", "report.md")), arm
    printed = tool("claude_code.py", "_bench/remove", "--records", records_r, "--work", work, "--remove-work")
    expect(printed, "_bench/remove: 1 kept now, 8 not kept yet")
    for arm, path in (("away", decoy), ("root", work), ("link", places["link"])):
        assert f"{arm} T14 v0: not kept. keep.py: {path} {refused}" in printed.splitlines(), printed
        assert not os.path.exists(os.path.join(kept_r, arm, "T14", "v0", "answer.txt")), arm
    assert "fine T14 v0: not" not in printed, printed
    assert not os.path.exists(places["fine"]) and not os.path.exists(places["fine"] + ".calls.jsonl")
    assert os.path.isfile(os.path.join(decoy, "answer.txt")) and os.path.isfile(decoy + ".calls.jsonl")
    assert os.path.isfile(os.path.join(work, "answer.txt")) and os.path.isdir(places["away"])
    assert os.path.isfile(os.path.join(elsewhere, "T14", "v0", "answer.txt"))
    os.remove(os.path.join(work, "answer.txt"))
    # The check that keep.py and claude_code.py share, by itself. claude_code.py asks it again before it removes.
    import keep
    away = os.path.join(real_work, "_bench", "remove", "away", "T14", "v0")
    assert keep.made_there(places["away"], away, real_work)
    assert not keep.made_there(decoy, away, real_work) and not keep.made_there(work, real_work, real_work)
    assert not keep.made_there(os.path.relpath(places["away"]), away, real_work)
    assert not keep.made_there(places["link"], os.path.join(real_work, "_bench", "remove", "link", "T14", "v0"), real_work)

    # ---- The script of the reader test keeps and removes only the box that its `setup` makes for a try, in the
    # directory that --work names. (Added 2026-12-11 by Claude Opus 5.5.)
    import argparse, contextlib, importlib.util, io
    spec = importlib.util.spec_from_file_location("reader", os.path.join(
        os.path.dirname(HERE), "runs", "babylon-lite", "camera", "2026-11-15-reader", "reader.py"))
    reader = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(reader)
    reader.TRIES = os.path.join(holder, "reader-tries")
    reader_work, reader_records = os.path.join(holder, "reader-work"), os.path.join(holder, "reader-records")
    reader_decoy = os.path.join(holder, "reader-decoy")
    os.makedirs(reader_records)
    # The box of plain-c is named through a link. The link is pointed elsewhere after the check. The folder of
    # plain-d holds a link to a file outside, where the script would write. (Added 2026-12-11 by Claude Opus 5.5.)
    shared = os.path.join(holder, "shared-link")
    os.symlink(reader_work, shared)
    reader_victim = os.path.join(holder, "reader-victim")
    os.makedirs(os.path.join(reader_victim, "plain-c", "t", "1", "app"))
    open(os.path.join(reader_victim, "plain-c", "t", "1", "app", "precious.txt"), "w").write("precious\n")
    for n, (arm, box) in enumerate((("plain-a", reader.box_of(reader_work, "plain-a", "t", 1)),
                                    ("plain-b", reader_decoy),
                                    ("plain-c", os.path.join(shared, "plain-c", "t", "1")),
                                    ("plain-d", reader.box_of(reader_work, "plain-d", "t", 1)))):
        os.makedirs(os.path.join(box, "app"))
        open(os.path.join(box, "app", "main.ts"), "w").write("export {};\n")
        tried = os.path.join(reader.TRIES, arm, "t", "1")
        os.makedirs(tried)
        open(os.path.join(tried, "request.md"), "w").write(f"Work in {box}/app.\n")
        json.dump({"arm": arm, "task": "t", "n": 1, "box": box, "subject": "bench-subject"},
                  open(os.path.join(tried, "setup.json"), "w"))
        write(os.path.join(reader_records, f"agent-b{n}.jsonl"), [
            {"type": "user", "message": {"role": "user", "content": f"Work in {box}/app."}},
            message("b0", 10, "SubagentHandback", "Done.")])
    os.symlink(victim, os.path.join(reader.TRIES, "plain-d", "t", "1", "lib-changes.txt"))
    looked = reader.bench_keep.claude_code

    def look_and_move(*given):
        """Reads the record as before. For plain-c, after the check, it first points the link elsewhere, as
        another process could."""
        if given[1].startswith(shared + os.sep) and os.path.realpath(shared) != os.path.realpath(reader_victim):
            os.remove(shared)
            os.symlink(reader_victim, shared)
        return looked(*given)
    reader.bench_keep.claude_code = look_and_move
    said = io.StringIO()
    with contextlib.redirect_stdout(said):
        reader.keep(argparse.Namespace(records=reader_records, model_starts="a-", model_as="a model", pristine=holder,
                                       wait=0, need=0, remove_work=True, work=reader_work))
    said = said.getvalue()
    expect(said, "kept plain-a/t/1 | lib: the try had no checkout",
           f"NOT KEPT, the box is not what `setup --work` makes for this try in {os.path.realpath(reader_work)}:"
           f" {reader_decoy}")
    assert os.path.isfile(os.path.join(reader.TRIES, "plain-a", "t", "1", "app", "main.ts"))
    assert not os.path.exists(reader.box_of(reader_work, "plain-a", "t", 1)), said
    assert os.path.isfile(os.path.join(reader_decoy, "app", "main.ts")), said
    assert sorted(os.listdir(os.path.join(reader.TRIES, "plain-b", "t", "1"))) == ["request.md", "setup.json"], said
    reader.bench_keep.claude_code = looked
    assert "kept plain-c/t/1" in said and os.path.realpath(shared) == os.path.realpath(reader_victim), said
    assert os.path.isfile(os.path.join(reader.TRIES, "plain-c", "t", "1", "app", "main.ts")), said
    assert not os.path.exists(os.path.join(reader.TRIES, "plain-c", "t", "1", "app", "precious.txt")), said
    assert os.path.isfile(os.path.join(reader_victim, "plain-c", "t", "1", "app", "precious.txt")), said
    assert not os.path.exists(reader.box_of(reader_work, "plain-c", "t", 1)), said
    expect(said, "NOT KEPT, a link is on the way to this file of the try: "
           + os.path.join(reader.TRIES, "plain-d", "t", "1", "lib-changes.txt"))
    assert open(victim).read() == "precious\n" and os.path.isdir(reader.box_of(reader_work, "plain-d", "t", 1))

    # ---- `reader.py grade` takes the task of a try from its place under tries/. It reads no answer through a
    # link: not one at the answer, and not one on the way to it. (Added 2026-12-11 by Claude Opus 5.5.)
    secret = os.path.join(holder, "secret.json")
    json.dump({"a": "a secret"}, open(secret, "w"))
    where = reader.answer_file("I1")
    grading = argparse.Namespace(pristine=holder, runner=holder, again=True)

    def to_grade(arm, task="I1"):
        """A kept try of the task I1, as `keep` leaves it, with no answer yet."""
        kept = os.path.join(reader.TRIES, arm, "I1", "1")
        os.makedirs(os.path.join(kept, "app"))
        json.dump({"arm": arm, "task": task, "n": 1, "box": "/x", "subject": "bench-subject"},
                  open(os.path.join(kept, "setup.json"), "w"))
        return kept
    # setup.json names a task outside tasks/, whose answer file is the secret.
    evil = os.path.join(holder, "evil-task")
    os.makedirs(evil)
    open(os.path.join(evil, "answer-file.txt"), "w").write(secret + "\n")
    json.dump({"a": True}, open(os.path.join(evil, "expected.json"), "w"))
    kept = to_grade("grade-a", task=evil)
    with contextlib.redirect_stdout(io.StringIO()):
        reader.grade_one(kept, grading)
    assert "a secret" not in open(os.path.join(kept, "grade.json")).read()
    # A link at the answer, and a link to a folder on the way to it.
    kept_b, kept_c = to_grade("grade-b"), to_grade("grade-c")
    os.makedirs(os.path.join(kept_b, "app", os.path.dirname(where)))
    os.symlink(secret, os.path.join(kept_b, "app", where))
    secret_notes = os.path.join(holder, "secret-notes")
    os.makedirs(secret_notes)
    shutil.copy(secret, os.path.join(secret_notes, os.path.basename(where)))
    os.symlink(secret_notes, os.path.join(kept_c, "app", os.path.dirname(where)))
    for kept, linked in ((kept_b, os.path.join(kept_b, "app", where)),
                         (kept_c, os.path.join(kept_c, "app", os.path.dirname(where)))):
        said = io.StringIO()
        with contextlib.redirect_stdout(said):
            assert reader.grade_one(kept, grading) is None, said.getvalue()
        expect(said.getvalue(), f"NOT GRADED, a link is on the way to the answer: {linked}")
        assert not os.path.exists(os.path.join(kept, "grade.json")) and not os.path.exists(os.path.join(kept, "grade.txt"))

    runs = os.path.join(holder, "runs", "_bench", "check")
    printed = tool("score.py", binary, runs)
    if show:
        print(printed)
    expect(printed,
           "open T14 v0: pass",
           "calls to ast-grep on the task's code: 3. 1 refused. 1 not right. 1 right. The first right one was call 3."
           " Besides: 2 for help or the like, 3 on files of its own (1 refused), 2 on code it piped in (1 refused).",
           f"outside its directory, the student named: {stray} (Bash); ../../notes.txt (Bash);"
           " a command that starts elsewhere: ls -la (Bash); a search with no place named: finish (Grep)",
           "output tokens: 750, in 4 messages. Before the first right call: 700.",
           "read and written, in tokens: 1,002 when the subject began, 1,402 when it made its first right call, 1,052 at its end.",
           "of what it read, about 10 tokens are the harness's own text, handed over after the student began.",
           "the subject took the task to be: Calls to finish whose last argument is done.",
           "the subject called its answer: sure",
           "open T14 v1: wrong",
           "missed 3 of 3 expected: src/app.js:129, src/app.js:130, src/app.js:132",
           "calls to ast-grep on the task's code: 1. 1 not right. None was right.",
           "shut T14 v0: wrong",
           "missed 1 of 3 expected: src/app.js:132",
           "output tokens: 900, in 1 message.",
           "read and written, in tokens: 1,002 when the subject began, 1,902 at its end.",
           "the subject called its answer: guess",
           "this failure is not sorted yet: write whose.txt",
           "open: 0 of 1 tasks passed on every try. 1 of 2 single tries passed. 1,070 output tokens."
           " 4 calls, 1 refused. 1 of 2 tries found a right call, after 3 calls and 700 output tokens in all."
           " What a subject had read and written grew by 35 tokens a try to its end, and by 400 to its first right call."
           " Of that, the harness's own text is 5 tokens a try to its end and 10 to its first right call."
           " Of 1 that did not pass: 0 the subject's, 0 the test's, 0 not known, 1 not sorted yet."
           " 1 named a place outside the subject's directory.",
           "shut: 0 of 1 tasks passed on every try. 0 of 1 single tries passed. 900 output tokens."
           " What a subject had read and written grew by 900 tokens a try to its end."
           " Of 1 that did not pass: 0 the subject's, 0 the test's, 0 not known, 1 not sorted yet.",
           "shut2 T14 v0: pass",
           "the subject was a `bench-subject-closed`, handed 2 tools: 0 besides a shell, its files and the hand-back",
           "the subject called its answer: unsure")
    tool("score.py", binary, runs, "--strict", ok=False)
    # Side by side. With the tool: the try that was right spent 700 before it was, and the other never
    # was right and spent all its 320. With no tool: the two arms are set try against try.
    expect(tool("compare.py", binary, runs),
           "all the tasks: T14",
           "open: 0 of 1 tasks passed on every try, 1 of 2 single tries passed."
           " Spent before the first right call: 1,020 in all, median 510. 1 of 2 tries made no right call.",
           "shut: 0 of 1 tries passed. Of the others: 0 refused by ast-grep, 1 ran and matched other code,"
           " 0 not a command of the form asked for. Called: guess 1, of which 0 passed.",
           "shut2: 1 of 1 tries passed. Called: unsure 1, of which 1 passed.",
           "shut against shut2: -1 of 1 pairs. Only the first passed in 0, only the second in 1."
           " Sign test 1.00. With resampling, -1 to -1. cannot tell")
    # Two runs read as one: here the same run twice, so each arm holds twice the tries.
    expect(tool("compare.py", binary, runs, runs), "2 runs read as one: check, check",
           "shut against shut2: -2 of 2 pairs. Only the first passed in 0, only the second in 2.")
    expect(tool("compare.py", binary, runs, "--without", "T14/v1"),
           "left out of every arm: T14/v1",
           "open: 1 of 1 tasks passed on every try, 1 of 1 single tries passed."
           " Spent before the first right call: 700 in all, median 700. 0 of 1 tries made no right call.")
    # The old names of flags still work, and `--help` shows none of them. setup.py has run above with `--subject`;
    # here it is parsed with each name, and compare.py is run with the old and the new `--each-` flag.
    import oldflags, setup as setup_py
    faults = oldflags.prove(setup_py.make_parser, [
        (["B", "W", "bout", "stance", "T14", "--subject", "bench-subject"], ["B", "W", "bout", "stance", "T14", "--student", "bench-subject"]),
        (["B", "W", "bout", "stance", "T14", "--subject=bench-subject"], ["B", "W", "bout", "stance", "T14", "--student=bench-subject"]),
    ], vars)
    assert not faults, faults
    assert tool("compare.py", binary, runs, "--each-task") == tool("compare.py", binary, runs, "--each-kata")
    # Run as the notes run them: each fails when its script leaves out the call of `rename`.
    absent = os.path.join(holder, "no-such-bout")
    faults = oldflags.same_run(os.path.join(HERE, "compare.py"), [([binary, absent, "--each-task"], [binary, absent, "--each-kata"])])
    faults += oldflags.same_run(os.path.join(HERE, "setup.py"), [(["B", "W", "bout", "stance", "T14", "--subject"], ["B", "W", "bout", "stance", "T14", "--student"])])
    assert not faults, faults
    for script in ("setup.py", "keep.py", "claude_code.py", "lines.py", "read_tokens.py", "start.py"):
        helped = tool(script, "--help")
        assert not oldflags.OLD.search(helped), f"{script} --help shows an old name:\n{helped}"
    # The rule for tries with no tool, on pairs made up here: 24 pairs, and a quarter of them is 6.
    import compare
    # What two arms had read and written before the first right call, set try against try.
    pairs = [(f"T{t:02d}", v, 0) for t in range(1, 6) for v in range(4)]
    level = {key: 9000 + 700 * n for n, key in enumerate(pairs)}
    def against(share, wobble=0):
        return compare.spent_less({k: level[k] * share + wobble * (1 if n % 2 else -1) for n, k in enumerate(pairs)}, level)
    assert "shown: the first spends less, by a third or more" in against(0.5)
    assert "shown: the second spends less, by a third or more" in against(2.0)
    assert "a saving, smaller than a third: the first spends less" in against(0.8)
    assert "a saving, smaller than a third: the second spends less" in against(1.2)
    assert "no saving as large as a third, either way" in against(1.0, wobble=2500)
    assert "cannot tell" in against(0.7, wobble=6000)
    assert "0.50 of it" in against(0.5) and "task by task, for a try: T01 " in against(0.5)
    # Beside the rule, the tasks are drawn again, each with all its pairs.
    assert "tasks drawn again, 0." in against(0.5), against(0.5)
    # A call asks what a row of a guide asks when only the path, the view or the order differs.
    ledger = os.path.join(holder, "guide.toml")
    open(ledger, "w").write('[[row]]\nname = "a"\nrun = "ast-grep outline --items structure --type function demo"\n'
                            'shows = "x"\n\n[[row]]\nname = "b"\nis = "y"\n')
    asked = score.of_guide(ledger)
    assert score.as_asked(["outline", "--type", "function", "--items=structure", "--view", "names", "--json", "src"]) in asked
    assert score.as_asked(["outline", "--items", "structure", "src"]) not in asked
    assert score.as_asked(["outline", "--items", "structure", "--type", "function", "--match", "x", "src"]) not in asked
    pairs = [(task, n) for task in "abcdef" for n in range(4)]
    def said(only_first, only_second, whole=False):
        first = {key: i < only_first for i, key in enumerate(pairs)}
        second = {key: only_first <= i < only_first + only_second for i, key in enumerate(pairs)}
        # The rule's answer is the first line. Beside it, the difference is given task by task.
        return compare.passes(first, second) if whole else compare.passes(first, second).split("\n")[0]
    assert said(10, 1).endswith("shown: the first passes more, by 6 of 24 or more"), said(10, 1)
    assert said(1, 10).endswith("shown: the second passes more, by 6 of 24 or more"), said(1, 10)
    assert said(0, 0).endswith("no difference as large as 6 of 24"), said(0, 0)
    assert said(1, 1).endswith("no difference as large as 6 of 24"), said(1, 1)
    assert said(4, 1).endswith("cannot tell"), said(4, 1)
    assert said(9, 4).endswith("cannot tell"), said(9, 4)
    # Ten pairs where only the first passed lie in three tasks of six. Drawn again by pair the sum
    # lies between 5 and 15, and drawn again by task between 2 and 18: tries at one task move together.
    whole = said(10, 0, whole=True).split("\n")
    assert "With resampling, +5 to +15." in whole[0], whole[0]
    assert "task by task: a +4, b +4, c +2, d +0, e +0, f +0." in whole[1], whole[1]
    assert whole[1].endswith("With the 6 tasks drawn again, +2 to +18."), whole[1]
    for arm, leaf in (("open", "v1"), ("shut", "v0")):
        open(os.path.join(runs, arm, "T14", leaf, "whose.txt"), "w").write(
            "the subject's: it had what it needed, and its answer misses calls the task describes\n")
    expect(tool("score.py", binary, runs, "--strict"),
           "this failure is sorted as: the subject's: it had what it needed",
           "Of 1 that did not pass: 1 the subject's, 0 the test's, 0 not known, 0 not sorted yet.")
    kept_calls = [json.loads(line) for line in open(os.path.join(runs, "open", "T14", "v0", "calls.jsonl"))]
    assert [c["stdin"] for c in kept_calls if "stdin" in c] == ["finish(done);\n"] * 2, kept_calls
    record = json.load(open(os.path.join(runs, "open", "T14", "v0", "record.json")))
    assert record["model"] == "a model" and record["code_unchanged"] is True and record["first_request_tokens"] == 1002

    # ---- a set where a pair of tasks has a body of code of its own
    import importlib.util, sets, variants
    spec = importlib.util.spec_from_file_location("bench_build", os.path.join(HERE, "build.py"))
    bench_build = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(bench_build)
    expect(tool("build.py", binary, "--set", "pair-example"), "pair-example, variant 0: 2 tasks, 3 expected matches")
    built = os.path.join(HERE, "built", "pair-example", "0")
    clean = sets.clean("pair-example", 0, "T01")
    assert clean == os.path.join(built, "bodies", "P01", "clean") == sets.clean("pair-example", 0, "T02")
    assert os.listdir(os.path.join(clean, "src")) == ["shapes.js"]
    assert sets.clean("pilot", 0, "T14") == os.path.join(HERE, "built", "pilot", "0", "clean")
    oracle = json.load(open(os.path.join(built, "oracle.json")))
    answers = dict(line.split(": ", 1) for line in open(os.path.join(built, "answers.txt")).read().splitlines() if line)
    worded = json.load(open(os.path.join(built, "tasks.json")))
    in_code = set(variants.WORD.findall(open(os.path.join(clean, "src", "shapes.js")).read()))

    def faults(bodies, expected):
        return "; ".join(bench_build.checked(binary, bodies, {"P01": clean}, {"P01": in_code}, expected, answers, worded)[0])

    assert faults({"P01": ["T01", "T02"]}, oracle) == ""
    # Each reference answer passes its own task and not the other.
    for mine, other in (("T01", "T02"), ("T02", "T01")):
        assert score.judged(binary, answers[mine], oracle[mine], clean)[0] == "pass"
        assert score.judged(binary, answers[mine], oracle[other], clean)[0] == "wrong"
    # Two tasks that expect the same items are no pair: one answer passes both, and the build must say so.
    expect(faults({"P01": ["T01", "T02"]}, dict(oracle, T02=oracle["T01"])), "the reference answer of T01 passes T02 too")
    # A task that a first guess passes is no test. Here: the exported function declarations, which is one item.
    first = sorted(oracle["T01"], key=lambda item: item["least"])[:1]
    expect(faults({"P01": ["T01"]}, dict(oracle, T01=first)),
           "T01 is passed by a plain command: ast-grep outline --type function src")
    # A try on such a set is handed the code of its task's own body.
    tool("setup.py", binary, work, "_bench/check-pair", "none", "T02", "--set", "pair-example")
    assert os.listdir(os.path.join(work, "_bench", "check-pair", "none", "T02", "v0", "src")) == ["shapes.js"]
    assert "exported arrow function" in open(os.path.join(work, "_bench", "check-pair", "none", "T02", "v0", "task.md")).read()

    # The version a subject is told is the binary's own, read from the very file the wrapper runs, and
    # setup.json keeps it. A binary of another version gets a note on standard error. One that cannot be run,
    # or cannot say its version, stops setup.py before anything is made. (Added 2026-12-01, for
    # ironblock/Kung-Fu#9 and the review of #13.)
    def script(name, body):
        path = os.path.join(holder, name)
        with open(path, "w") as f:
            f.write("#!/bin/sh\n" + body)
        os.chmod(path, 0o755)
        return path
    older = script("older-ast-grep", f'if [ "$1" = "--version" ]; then echo "ast-grep 0.0.1"; exit 0; fi\n'
                                     f'exec "{binary}" "$@"\n')
    expect(tool("setup.py", older, work, "_bench/check-v", "older", "T14"), "note: the binary is ast-grep 0.0.1")
    there = os.path.join(work, "_bench", "check-v", "older", "T14", "v0")
    kept_v = os.path.join(holder, "runs", "_bench", "check-v", "older", "T14", "v0")
    expect(open(os.path.join(there, "task.md")).read(), "It will be run with ast-grep 0.0.1")
    expect(open(os.path.join(kept_v, "request.md")).read(), "bin/ast-grep (ast-grep 0.0.1)")
    assert json.load(open(os.path.join(kept_v, "setup.json")))["ast-grep"] == "0.0.1"
    # Made anew with a binary of another version, the task would differ, and nothing is changed.
    expect(tool("setup.py", binary, work, "_bench/check-v", "older", "T14", "--again", ok=False), "Nothing was changed")
    expect(open(os.path.join(there, "task.md")).read(), "It will be run with ast-grep 0.0.1")
    silent = script("silent-ast-grep", "exit 3\n")
    for bad, says in ((os.path.join(holder, "no-such-binary"), "cannot be run"),
                      (silent, "exited 3 and printed ``")):
        expect(tool("setup.py", bad, work, "_bench/check-v", "bad", "T14", ok=False), says)
        assert not os.path.exists(os.path.join(work, "_bench", "check-v", "bad")), bad
        assert not os.path.exists(os.path.join(holder, "runs", "_bench", "check-v", "bad")), bad

    shutil.rmtree(holder)
    print("the instrument does what it says")


if __name__ == "__main__":
    main()
