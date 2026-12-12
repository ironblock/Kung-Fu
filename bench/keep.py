#!/usr/bin/env python3
"""Keep what one student sent back, once it has finished.

Usage: keep.py <bout> <stance> <kata> [--variant N] --claude-code TRANSCRIPT --work WORK
               [--model-as WORDS]

`setup.py` made the bout ready and wrote `request.md`. After the student has
finished, this copies beside the request:

  answer.txt    the file the student wrote, as it stood when the student finished
  report.md     what the student reported back, word for word
  calls.jsonl   every call the student made to ast-grep, in order
  record.json   what the harness's record says the student spent: the output
                tokens of each message it wrote, and when it wrote each one

It keeps nothing unless the record shows that the student has finished. A copy
made while a student is still working is a copy of something else.

It also keeps nothing unless the request in the record is `request.md`, word for
word. What is kept as the request is then what the student received.

`--claude-code` reads the record that Claude Code keeps of a subagent: one JSON
object on each line. Another harness needs a reader of its own.

`--model-as` writes these words where the record names the model.

`--work` takes the path of the work directory that was given to `setup.py`. Each
`setup.json` is a file in this repository, and a commit may have changed it. So
this program reads the student's files only from the path that `setup.py` gives
the attempt inside that work directory. (Added 2026-12-11 by Claude Opus 5.5.)

This program follows any symbolic link before it compares the paths. When
`setup.json` names another path for the student's directory or its calls, this
program keeps nothing, and names that path.

This program takes the task and the variant from the attempt's place under `runs/`,
not from `setup.json`. It also keeps nothing in three more cases:

  the set in `setup.json` is not the name of a set
  `closed` in `setup.json` does not agree with `calls`, or with the `bin` that
    `setup.py` makes only for an attempt that is not closed
  a file that this program would write in the attempt's folder is a link, or is
    reached through one

The student was told to stay in its directory. Nothing holds it there: it works on
a machine that also has the answers, the guides and the other students' work. So
this reads every call the student made to one of its tools, and writes down in
`record.json`, under `outside`, each sign that it left:

  a full path that exists on this machine and is not in the student's directory
  a word that climbs with `..`, or starts from the home directory
  a shell command that does not start with `cd` to the student's directory
  a search for files or in files with no place named

`score.py` prints them. A sign is not a breach: a reader judges each one. And a
shell command can go where its words do not say, so no sign is not proof.

Claude Code writes two small files beside a subagent's record: one says what
kind of subagent it was and whether it has finished, the other names every tool
it was handed. Where they are there, both go into `record.json` under `subject`.
When `setup.py` named the kind of student an attempt is for, a record of another kind
is not kept: a study that says its students had a shell and their files alone
must not hold an attempt by a student that was handed more.
"""
import argparse, datetime, filecmp, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sets  # noqa: E402
# Where runs are kept. The self-check keeps its own somewhere else.
RUNS = os.environ.get("KUNG_FU_RUNS") or os.path.join(os.path.dirname(HERE), "runs")  # bench/runs until the move, 2026-12-01


def seconds(stamp):
    """A time such as 2026-11-11T08:26:17.123Z, in seconds since 1970."""
    return datetime.datetime.fromisoformat(stamp.replace("Z", "+00:00")).timestamp()


FULL_PATH = re.compile(r"(?<![\w$.~/-])/(?:[\w.+@-]+/)*[\w.+@-]+")
WORD = re.compile(r"[^\s'\"`;|&<>()=]+")


def strings(value):
    """Every string inside what a tool was called with."""
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for inner in value.values():
            yield from strings(inner)
    elif isinstance(value, list):
        for inner in value:
            yield from strings(inner)


def signs(tool, given, work):
    """The signs, in one call to a tool, that the student left its directory `work`."""
    for text in strings(given):
        for path in FULL_PATH.findall(text):
            path = os.path.normpath(path)
            inside = path == work or path.startswith(work + os.sep)
            if not inside and path != "/dev/null" and os.path.lexists(path):
                yield path
        for word in WORD.findall(text):
            if re.search(r"(^|/)\.\.(/|$)", word) or word == "~" or word.startswith("~/") or "$HOME" in word \
                    or "${HOME}" in word:
                yield word
    if tool == "Bash" and isinstance(given, dict):
        command = (given.get("command") or "").strip()
        if not re.match(r"cd\s+['\"]?" + re.escape(work) + r"/?['\"]?(\s|;|&|$)", command):
            yield "a command that starts elsewhere: " + " ".join(command.split())[:400]
    if tool in ("Glob", "Grep") and isinstance(given, dict) and not given.get("path"):
        yield f"a search with no place named: {given.get('pattern')}"


def beside(path, ending):
    """What Claude Code wrote beside a record: `agent-x.jsonl` has `agent-x.meta.json` and `agent-x.prefix.json`."""
    stem = path[:-len(".jsonl")] if path.endswith(".jsonl") else path
    try:
        return json.load(open(stem + ending, encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def claude_code(path, work=None):
    """Read a subagent's record.

    Return (messages, report, models, size of the first request, the request, signs that it left `work`,
    what kind of student it was and the tools it was handed, what the harness added after it began).
    """
    order, by_id, report, first_in, request, outside, last_words = [], {}, None, None, None, [], None
    added = []
    for raw in open(path, encoding="utf-8"):
        try:
            entry = json.loads(raw)
        except ValueError:
            continue
        message = entry.get("message") or {}
        if entry.get("type") == "user" and request is None:
            # The first thing the subject was sent, after the harness's own instructions.
            content = message.get("content")
            if isinstance(content, str):
                request = content
            elif isinstance(content, list):
                request = next((b.get("text") for b in content
                                if isinstance(b, dict) and b.get("type") == "text"), None)
        if entry.get("type") == "attachment":
            piece = entry.get("attachment") or {}
            if piece.get("type") == "mcp_instructions_delta":
                # What the harness itself hands the subject after it began: instructions for the services
                # connected to the session. The subject did not ask for them, and they are in what it read.
                added.append({"what": "instructions for the session's connected services",
                              "after message": len(order),
                              "characters": sum(len(b) for b in piece.get("addedBlocks") or [])})
            continue
        if entry.get("type") != "assistant":
            continue
        usage = message.get("usage") or {}
        name = message.get("id")
        if name not in by_id:
            by_id[name] = {"at": 0.0, "output_tokens": 0, "read": 0, "tools": [], "model": message.get("model")}
            order.append(name)
            if first_in is None:
                first_in = sum(usage.get(key) or 0 for key in
                               ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
        kept = by_id[name]
        kept["output_tokens"] = max(kept["output_tokens"], usage.get("output_tokens") or 0)
        # What the subject had in front of it when it wrote this message: everything it was sent and had
        # read by then, and everything it had written before. The harness counts it in three parts.
        kept["read"] = max(kept["read"], sum(usage.get(key) or 0 for key in
                                            ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens")))
        if entry.get("timestamp"):
            kept["at"] = max(kept["at"], seconds(entry["timestamp"]))
        blocks = [b for b in message.get("content") or [] if isinstance(b, dict)]
        said = "\n".join(b.get("text") or "" for b in blocks if b.get("type") == "text").strip()
        if said or any(b.get("type") == "tool_use" for b in blocks):
            # The words of the last message that called no tool: how a subject with no hand-back tool reports.
            last_words = said if said and not any(b.get("type") == "tool_use" for b in blocks) else None
        for block in blocks:
            if block.get("type") == "tool_use":
                kept["tools"].append(block.get("name"))
                if work and block.get("name") != "SubagentHandback":
                    for place in signs(block.get("name"), block.get("input"), work):
                        sign = {"tool": block.get("name"), "place": place}
                        if sign not in outside:
                            outside.append(sign)
                # The call that hands the report back, and so ends the subject's work.
                if block.get("name") == "SubagentHandback":
                    report = (block.get("input") or {}).get("message")
    models = sorted({by_id[name]["model"] for name in order if by_id[name]["model"]})
    messages = [{"at": by_id[n]["at"], "output_tokens": by_id[n]["output_tokens"], "read": by_id[n]["read"],
                 "tools": by_id[n]["tools"]} for n in order]
    meta = beside(path, ".meta.json")
    handed = (beside(path, ".prefix.json").get("state") or {}).get("toolNames")
    if report is None and meta.get("finished") is True and last_words:
        report = last_words
    subject = {"type": meta.get("agentType"), "tools": handed} if meta or handed else None
    return messages, report, models, first_in, request, outside, subject, added


def made_there(path, made, root):
    """Whether `path`, with its links resolved, is `made`, a place strictly inside the directory `root`."""
    if not isinstance(path, str) or not os.path.isabs(path) or os.path.normpath(made) != made:
        return False
    return made != root and os.path.commonpath([root, made]) == root and os.path.realpath(path) == made


def no_link(folder, names, root):
    """The first of `names` in `folder` that is a link, or `folder` itself when a link is on its way from `root`.
    None when there is no link. (Added 2026-12-11 by Claude Opus 5.5.)"""
    real_root = os.path.realpath(root)
    if not made_there(os.path.abspath(folder), os.path.join(real_root, os.path.relpath(folder, root)), real_root):
        return folder
    return next((os.path.join(folder, name) for name in names if os.path.islink(os.path.join(folder, name))), None)


def write_file(path, text):
    """Write `text` to `path`, and never through a link: a link that is put there meanwhile is not followed.
    (Added 2026-12-11 by Claude Opus 5.5.)"""
    try:
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW, 0o644)
    except OSError as err:
        sys.exit(f"{os.path.basename(sys.argv[0])}: {path} was not written, so that no link is followed:"
                 f" {err.strerror}")
    with os.fdopen(fd, "wb") as f:
        f.write(text.encode("utf-8") if isinstance(text, str) else text)


def main():
    parser = argparse.ArgumentParser(description="Keep what one student sent back, once it has finished.")
    parser.add_argument("run", metavar="BOUT")
    parser.add_argument("arm", metavar="STANCE")
    parser.add_argument("task", metavar="KATA")
    parser.add_argument("--variant", type=int, default=0)
    parser.add_argument("--claude-code", required=True, metavar="TRANSCRIPT",
                        help="the record Claude Code keeps of the subagent")
    parser.add_argument("--model-as", metavar="WORDS", help="write these words in place of the model's name")
    parser.add_argument("--work", required=True, help="the work directory that was given to setup.py")
    args = parser.parse_args()

    kept = os.path.join(RUNS, args.run, args.arm, args.task, f"v{args.variant}")
    try:
        setup = json.load(open(os.path.join(kept, "setup.json"), encoding="utf-8"))
    except OSError:
        sys.exit(f"keep.py: {kept} has no setup.json. Run setup.py first.")
    if os.path.exists(os.path.join(kept, "record.json")):
        sys.exit(f"keep.py: {kept} is already kept. An attempt is kept once.")
    # A setup.json is kept in this repository, so it may have been changed. Read only from what setup.py makes
    # for this try in the work directory it was given. (Added 2026-12-11 by Claude Opus 5.5.)
    root = os.path.realpath(args.work)
    made = os.path.join(root, os.path.relpath(kept, RUNS))
    calls_made = None if setup.get("closed") else made + ".calls.jsonl"
    for path, must in ((setup.get("work"), made), (setup.get("calls"), calls_made)):
        if must and not made_there(path, must, root):
            sys.exit(f"keep.py: {path} is not what setup.py makes for this try in {root}. Nothing was kept.")
    # The task and the variant are taken from the try's place, and the set must be a name. For a try that is not
    # closed, setup.py makes `bin` and writes `calls`, and for a closed try it does neither. So `closed` must
    # agree with both. A link in the try's folder under runs/ is not written through.
    # (Added 2026-12-11 by Claude Opus 5.5.)
    closed, set_name = setup.get("closed"), setup.get("set", "pilot")
    if closed not in (True, False) or (setup.get("calls") is None) != closed:
        sys.exit(f"keep.py: in setup.json, `closed` is {json.dumps(closed)} and `calls` is"
                 f" {json.dumps(setup.get('calls'))}. setup.py writes `calls` only when `closed` is false."
                 " Nothing was kept.")
    if closed and os.path.lexists(os.path.join(made, "bin")):
        sys.exit(f"keep.py: setup.json says the attempt is closed, and {os.path.join(made, 'bin')} is there."
                 " setup.py makes `bin` only for an attempt that is not closed. Nothing was kept.")
    if not closed and not os.path.isfile(os.path.join(made, "bin", "ast-grep")):
        sys.exit(f"keep.py: setup.json says the attempt is not closed, and {os.path.join(made, 'bin', 'ast-grep')} is"
                 " not there. setup.py makes it for every attempt that is not closed. Nothing was kept.")
    if not isinstance(set_name, str) or not re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9._-]*", set_name):
        sys.exit(f"keep.py: {json.dumps(set_name)}, the set in setup.json, is not the name of a set. Nothing was kept.")
    linked = no_link(kept, ("answer.txt", "report.md", "record.json", "calls.jsonl"), RUNS)
    if linked:
        sys.exit(f"keep.py: {linked} is a link, or is reached through one. Nothing was kept.")

    messages, report, models, first_in, request, outside, subject, added = claude_code(args.claude_code, setup["work"])
    if report is None:
        sys.exit("keep.py: the record shows no report from the student, so it has not finished. Nothing was kept.")
    if setup.get("subject") and (subject or {}).get("type") != setup["subject"]:
        sys.exit(f"keep.py: this attempt is for a student of the kind `{setup['subject']}`, and the record is of"
                 f" `{(subject or {}).get('type')}`. Nothing was kept.")
    on_file = open(os.path.join(kept, "request.md"), encoding="utf-8").read()
    if (request or "").strip() != on_file.strip():
        sys.exit("keep.py: the request in the record is not request.md. The student was sent other words."
                 " Nothing was kept.")
    answer = os.path.join(made, "answer.txt")
    if not os.path.isfile(answer):
        sys.exit(f"keep.py: the subject finished and wrote no {answer}. Nothing was kept.")

    record = {
        "harness": "claude-code",
        "model": args.model_as or ", ".join(models),
        "first_request_tokens": first_in,
        "output_tokens": sum(m["output_tokens"] for m in messages),
        "messages": messages,
        "outside": outside,
        # What the harness handed the subject after it began, which the subject did not ask for.
        "added": added,
    }
    if subject:
        record["subject"] = subject
    if not closed:
        # The subject was told to leave the code alone. Say so if it did not.
        clean = os.path.join(sets.clean(set_name, args.variant, args.task), "src")
        same = filecmp.dircmp(os.path.join(made, "src"), clean)
        record["code_unchanged"] = not (same.diff_files or same.left_only or same.right_only or same.funny_files)
        calls = []
        if os.path.isfile(calls_made):
            for line in open(calls_made, encoding="utf-8"):
                call = json.loads(line)
                # Where the call ran, as seen from the subject's directory.
                call["cwd"] = os.path.relpath(call["cwd"], setup["work"])
                calls.append(call)
        write_file(os.path.join(kept, "calls.jsonl"), "".join(json.dumps(call) + "\n" for call in calls))
    write_file(os.path.join(kept, "answer.txt"), open(answer, "rb").read())
    write_file(os.path.join(kept, "report.md"), report if report.endswith("\n") else report + "\n")
    write_file(os.path.join(kept, "record.json"), json.dumps(record, indent=1) + "\n")
    print(f"kept in {kept}")
    if outside:
        print(f"  {len(outside)} sign{'' if len(outside) == 1 else 's'} that the subject left its directory:"
              " score.py prints them")


if __name__ == "__main__":
    main()
