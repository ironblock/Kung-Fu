#!/usr/bin/env python3
"""Send a closed attempt at an ast-grep kata to a model that is sent one message and gives one reply, and keep it.

    endpoint.py send BOUT STANCE KATA [--variant N] --work WORK
                     (--base-url URL --model NAME --model-as WORDS [--api-key-env VAR] | --via-claude MODEL)
                     [--extra JSON] [--temperature T] [--max-tokens N] [--timeout 900] [--system TEXT]
                     --raw DIR
    endpoint.py message BOUT STANCE KATA [--variant N] --work WORK
    endpoint.py selfcheck [AST_GREP]

Written 2026-12-14 by Claude Opus 5.5, for ironblock/Kung-Fu#53.

`bench/setup.py --closed` makes the attempt ready, as for a subagent of the kind `bench-subject-closed`. Such a
subagent can open its files. A model behind an OpenAI-compatible endpoint cannot, so this sends one message:

    the attempt's request.md, as setup.py wrote it;
    then a blank line and the line "You cannot open files from where you are, so here is each of those files,
    whole:";
    then each file in the student's directory, task.md first and then the others by name, each as a line
    "FILE: <name>" followed by its content in a fenced block;
    then the form of the reply (REPLY, below).

`message` prints that message and sends nothing.

The answer. The reply must hold a fenced block for answer.txt: the line "FILE: answer.txt" just above the
block, or as its first line, in bold or in backticks or plain. This is the one form that is read, and it is fixed
here, before any attempt. When there is more than one such block, the last counts, as in small.py. The reasoning
is taken out of the reply first, as small.py takes it out. The command is the first line in the block that is not
blank. A reply with no such block wrote no answer: answer.txt is kept empty, and the referee fails it. What
follows the block is the report.

What is kept, beside setup.py's request.md and task.md, in the attempt's folder under runs/:

    sent.md       the whole message, as the model received it
    answer.txt    the answer, as read from the reply
    report.md     the rest of the reply after the answer's block
    reasoning.txt the reasoning taken out of the reply, whole; empty when there was none
    record.json   what was sent to the sampler and what the reply spent, in the form score.py reads

The raw request and response go to --raw, which must be outside the repository, as small.py does. The endpoint's
address, and the id the endpoint knows the model by, are written only there. record.json names the model by
--model-as. Nothing is kept when what would be kept holds a secret's value, an email address, a session link or a
model identifier (box.private_in).

record.json also holds the system message, the usage as the server gave it, and how the answer was found.

What is sent to the sampler. --temperature and --max-tokens are sent only when given; --extra is merged into the
body, as in small.py, and is written into record.json. The effort a model is asked for goes in --extra, as
'{"chat_template_kwargs": {"reasoning_effort": "low"}}'. When no effort is sent, record.json says so, and the
server's own default applies.

The tokens are the ones the server reports. When it reports none, they are estimated from the bytes, and
record.json says so. Seconds are written down and decide nothing.

--via-claude MODEL sends the same message through the local `claude` program with no tools, as small.py does, so
that the sifu can be run on the request exactly as this sends it. One thing differs: `claude` always gets a system
message, VIA_CLAUDE_SYSTEM unless --system gives another, where an endpoint gets one only with --system. Each
record names the system message it was sent.

One attempt is sent for each call. To send several at once, run several calls.
"""
import argparse, hashlib, json, os, re, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import small  # noqa: E402  the senders, and the taking out of reasoning
import keep  # noqa: E402  the checks on the paths that setup.py makes, and writing with no link followed
import box  # noqa: E402  the scan for what must not go into the repository

RUNS = os.environ.get("KUNG_FU_RUNS") or os.path.join(os.path.dirname(HERE), "runs")

HEADING = "You cannot open files from where you are, so here is each of those files, whole:"
REPLY = ("Reply with your answer as a line 'FILE: answer.txt' followed by the whole content of answer.txt in one "
         "fenced block. After that block, give the report in the structure the request asks for.")
NOT_SENT = "not sent: the server's own value applies"
VIA_CLAUDE_SYSTEM = "Do what the message asks, in the form it asks for."
ANSWER = re.compile(r"^FILE:\s*answer\.txt\s*$")
FENCE = re.compile(r"^(`{3,}|~{3,})")


def place(args):
    """The attempt's folder under runs/, and its setup.json."""
    kept = os.path.join(RUNS, args.run, args.arm, args.task, f"v{args.variant}")
    try:
        setup = json.load(open(os.path.join(kept, "setup.json"), encoding="utf-8"))
    except OSError:
        sys.exit(f"endpoint.py: {kept} has no setup.json. Run setup.py --closed first.")
    if setup.get("closed") is not True or setup.get("calls") is not None:
        sys.exit(f"endpoint.py: {kept} is not a closed attempt. This sends only closed attempts.")
    root = os.path.realpath(args.work)
    made = os.path.join(root, os.path.relpath(kept, RUNS))
    if not keep.made_there(setup.get("work"), made, root):
        sys.exit(f"endpoint.py: {setup.get('work')} is not what setup.py makes for this attempt in {root}.")
    return kept, setup, made


def message_of(request, folder):
    """The one message: the request, then every file in the student's directory, then the form of the reply."""
    names = sorted(os.listdir(folder), key=lambda n: (n != "task.md", n))
    parts = [request.rstrip("\n"), "", HEADING]
    for name in names:
        path = os.path.join(folder, name)
        if not os.path.isfile(path) or os.path.islink(path):
            sys.exit(f"endpoint.py: {path} is not a plain file. A closed attempt's directory holds only files.")
        content = open(path, encoding="utf-8").read()
        fence = small.fence_for(content)
        parts += ["", f"FILE: {name}", fence, content.rstrip("\n"), fence]
    parts += ["", REPLY]
    return "\n".join(parts) + "\n"


def read_reply(text):
    """(answer, report, reasoning, how). answer is None when the reply holds no block for answer.txt.

    A block for answer.txt is a fenced block that has the line "FILE: answer.txt" just above it, with blank lines
    between allowed, or as the first line inside it, as small.py also takes it. The line may be in bold or in
    backticks. When the reply holds more than one such block, the last one counts, as in small.py. `how` says
    which of these was seen, so that a reader can count them."""
    content, reasoning = small.split_reasoning(text)
    lines = content.split("\n")
    found = []
    for i, line in enumerate(lines):
        opened = FENCE.match(line.strip())
        if not opened:
            continue
        mark = opened.group(1)
        end = next((k for k in range(i + 1, len(lines))
                    if lines[k].strip().startswith(mark[0] * len(mark)) and set(lines[k].strip()) == {mark[0]}), None)
        if end is None:
            continue
        inside = lines[i + 1:end]
        above = i - 1
        while above >= 0 and not lines[above].strip():
            above -= 1
        if above >= 0 and is_file_line(lines[above]):
            found.append((inside, end, "above the block"))
        elif inside and is_file_line(inside[0]):
            found.append((inside[1:], end, "inside the block"))
    if not found:
        return None, content.strip(), reasoning, {"blocks for answer.txt": 0}
    inside, end, where = found[-1]
    body = [b for b in inside if b.strip()]
    answer = (body[0].strip() + "\n") if body else ""
    return answer, "\n".join(lines[end + 1:]).strip(), reasoning, {"blocks for answer.txt": len(found),
                                                                     "the FILE line": where}


def is_file_line(line):
    return bool(ANSWER.match(line.strip().strip("*`").strip()))


def effort_of(extra, via_claude):
    """What record.json says of the effort. "not sent" only when nothing was merged into the body."""
    if via_claude:
        return "--effort medium, as the `claude` command of small.py sends it"
    if not extra or not any(k in extra for k in ("chat_template_kwargs", "reasoning_effort", "reasoning")):
        return NOT_SENT
    kwargs = extra.get("chat_template_kwargs")
    if isinstance(kwargs, dict) and "reasoning_effort" in kwargs:
        return kwargs["reasoning_effort"]
    if "reasoning_effort" in extra:
        return extra["reasoning_effort"]
    return "not in a form this script reads: see `extra`"


def send(args):
    if bool(args.via_claude) == bool(args.base_url):
        sys.exit("endpoint.py: give --base-url and --model, or --via-claude MODEL")
    if args.base_url and not args.model:
        sys.exit("endpoint.py: --base-url needs --model")
    if args.via_claude and not args.system:
        args.system = VIA_CLAUDE_SYSTEM
    if args.api_key_env and not os.environ.get(args.api_key_env):
        sys.exit(f"endpoint.py: --api-key-env names {args.api_key_env}, which is not set")
    if args.base_url and not args.model_as:
        sys.exit("endpoint.py: give --model-as, the words that name the model in the record. The id the endpoint"
                 " knows the model by is not written into the repository.")
    raw_at = os.path.realpath(args.raw)
    repo = os.path.realpath(os.path.dirname(HERE))
    if raw_at == repo or raw_at.startswith(repo + os.sep):
        sys.exit("endpoint.py: --raw must be outside this repository")
    if args.via_claude and (args.extra or args.temperature is not None or args.max_tokens is not None):
        sys.exit("endpoint.py: --extra, --temperature and --max-tokens go to an endpoint, not through --via-claude")
    extra = small.extra_of(args.extra)
    args.extra = extra
    kept, setup, made = place(args)
    if setup.get("subject") and not str(setup["subject"]).startswith("endpoint"):
        sys.exit(f"endpoint.py: {kept} was set up for a student of the kind `{setup['subject']}`. This script sends"
                 " only an attempt set up with no --student, or with a kind that begins `endpoint`.")
    if os.path.exists(os.path.join(kept, "record.json")):
        sys.exit(f"endpoint.py: {kept} is already kept. An attempt is sent once.")
    linked = keep.no_link(kept, ("sent.md", "answer.txt", "report.md", "reasoning.txt", "record.json"), RUNS)
    if linked:
        sys.exit(f"endpoint.py: {linked} is a link, or is reached through one. Nothing was sent.")
    request = open(os.path.join(kept, "request.md"), encoding="utf-8").read()
    message = message_of(request, made)
    raw = os.path.join(os.path.abspath(args.raw), os.path.relpath(kept, RUNS))
    os.makedirs(raw, exist_ok=True)
    try:
        got = small.send_claude(args, message, raw) if args.via_claude else small.send_endpoint(args, message, raw)
    except small.NotRun as err:
        sys.exit(f"endpoint.py: nothing was kept: {err}")
    answer, report, reasoning, how = read_reply(got["text"])
    reasoning = "\n".join(r for r in (got.get("reasoning") or "", reasoning) if r)
    tokens = got["tokens"]
    record = {
        "harness": "claude -p, no tools" if args.via_claude else "endpoint, one message",
        "model": args.model_as or box.model_words(args.via_claude),
        "first_request_tokens": tokens.get("first request") or tokens.get("input"),
        "output_tokens": tokens.get("output") or 0,
        "tokens": tokens,
        "messages": [{"at": time.time(), "output_tokens": tokens.get("output") or 0,
                      "read": tokens.get("first request") or tokens.get("input") or 0, "tools": []}],
        "outside": [],
        "added": [],
        "subject": {"type": setup.get("subject") or "endpoint", "tools": []},
        "system message": args.system,
        "sent": {"bytes": len(message.encode()), "sha256": hashlib.sha256(message.encode()).hexdigest()},
        "temperature": args.temperature if args.temperature is not None else NOT_SENT,
        "max tokens": args.max_tokens if args.max_tokens is not None else NOT_SENT,
        "extra": extra,
        "effort": effort_of(extra, args.via_claude),
        "finish reason": got.get("finish reason"),
        "cut off": got.get("cut off"),
        "answer found": answer is not None,
        "how the answer was found": how,
        "reasoning: only a closing tag": "</think>" in got["text"].lower() and "<think>" not in got["text"].lower(),
        "reasoning: ended inside it": bool(small.THINK_OPENS.search(small.THINK.sub("", got["text"])))
                                      and not small.THINK_CLOSES.search(small.THINK.sub("", got["text"])),
        "reasoning bytes": len(reasoning.encode()),
        "seconds, which decide nothing": got["seconds"],
    }
    usage = usage_of(raw)
    if usage:
        record["usage, as the server gave it"] = usage
    if "files left in the empty directory" in got:
        record["files left in the empty directory"] = got["files left in the empty directory"]
    found = sorted({kind for text in (message, answer or "", report or "", reasoning, json.dumps(record))
                    for kind in box.private_in(text)})
    if found:
        sys.exit(f"endpoint.py: nothing was kept, because what would be kept holds " + ", ".join(found)
                 + f". The raw reply is in {raw}.")
    keep.write_file(os.path.join(kept, "sent.md"), message)
    keep.write_file(os.path.join(kept, "answer.txt"), answer or "")
    keep.write_file(os.path.join(kept, "report.md"), (report or "") + "\n")
    keep.write_file(os.path.join(kept, "reasoning.txt"), reasoning + ("\n" if reasoning else ""))
    keep.write_file(os.path.join(kept, "record.json"), json.dumps(record, indent=1) + "\n")
    said = "no answer found" if answer is None else f"answer: {answer.strip()}"
    print(f"kept in {kept}: {said}; output tokens {record['output_tokens']}"
          + ("; cut off by its length limit" if record["cut off"] else ""))


def usage_of(raw):
    """The usage the server gave, whole, as response.json holds it under --raw. None when there is none."""
    try:
        usage = json.load(open(os.path.join(raw, "response.json"), encoding="utf-8")).get("usage")
    except (OSError, ValueError, AttributeError):
        return None
    return usage if isinstance(usage, dict) else None


def show(args):
    kept, _, made = place(args)
    sys.stdout.write(message_of(open(os.path.join(kept, "request.md"), encoding="utf-8").read(), made))


CASES = [
    ("plain", "FILE: answer.txt\n```\nast-grep run -p 'f($A)' src\n```\nA. Calls of f.\nB. sure",
     "ast-grep run -p 'f($A)' src\n", "A. Calls of f.\nB. sure"),
    ("reasoning first", "<think>maybe FILE: answer.txt\n```\nwrong\n```</think>\nFILE: answer.txt\n```sh\nright src\n```\nB. guess",
     "right src\n", "B. guess"),
    ("only a closing tag", "drafting...\n</think>\n\nFILE: answer.txt\n\n```\nok src\n```\n", "ok src\n", ""),
    ("no block", "ast-grep run -p 'x' src", None, "ast-grep run -p 'x' src"),
    ("ended in its reasoning", "FILE: answer.txt\n```\nkept src\n```\nB. sure\n<think>and then", "kept src\n", "B. sure"),
    ("a longer fence", "FILE: answer.txt\n````\nast-grep run -p '```' src\n````\nB. unsure",
     "ast-grep run -p '```' src\n", "B. unsure"),
    ("in bold", "**FILE: answer.txt**\n```\nbold src\n```\nB. sure", "bold src\n", "B. sure"),
    ("in backticks", "`FILE: answer.txt`\n```\nticks src\n```", "ticks src\n", ""),
    ("inside the block", "```\nFILE: answer.txt\ninside src\n```\nB. guess", "inside src\n", "B. guess"),
    ("two blocks: the last counts", "FILE: answer.txt\n```\nfirst src\n```\nOn second thought:\nFILE: answer.txt\n```\nsecond src\n```\nB. unsure",
     "second src\n", "B. unsure"),
    ("a block for another file", "FILE: notes.txt\n```\nnot this\n```", None, "FILE: notes.txt\n```\nnot this\n```"),
]

EFFORTS = [
    ("nothing merged", {}, False, NOT_SENT),
    ("in the chat template", {"chat_template_kwargs": {"reasoning_effort": "low"}}, False, "low"),
    ("at the top of the body", {"reasoning_effort": "high"}, False, "high"),
    ("another switch", {"chat_template_kwargs": {"enable_thinking": False}}, False,
     "not in a form this script reads: see `extra`"),
    ("through claude", {}, True, "--effort medium, as the `claude` command of small.py sends it"),
]


def selfcheck(args=None):
    bad = 0
    for name, extra, via, want in EFFORTS:
        got = effort_of(extra, via)
        bad += got != want
        print(("ok     " if got == want else "FAILED ") + f"effort, {name}: {got!r}")
    for name, reply, answer, report in CASES:
        got, said, _, _ = read_reply(reply)
        if got != answer or said != report:
            bad += 1
            print(f"FAILED {name}: read {got!r} and {said!r}; wanted {answer!r} and {report!r}")
        else:
            print(f"ok     {name}")
    bad += fake_server(getattr(args, "binary", None))
    print("endpoint.py selfcheck: " + ("every case as it must be" if not bad else f"{bad} failed"))
    return 1 if bad else 0


def fake_server(binary=None):
    """Set up a closed attempt in a made-up bout, send it to a fake server on this machine, and look at what is
    kept: the answer, the report, the reasoning, the tokens, and what the server was sent."""
    import http.server, threading, subprocess
    seen = {}

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            seen["body"] = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            reply = {"choices": [{"message": {"content": "FILE: answer.txt\n```\nast-grep run -p 'x' src\n```\nB. sure",
                                              "reasoning_content": "I think so."}, "finish_reason": "stop"}],
                     "usage": {"prompt_tokens": 321, "completion_tokens": 45,
                               "completion_tokens_details": {"reasoning_tokens": 7}}}
            data = json.dumps(reply).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *_):
            pass

    server = http.server.HTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    bad = 0
    with tempfile.TemporaryDirectory(prefix="endpoint-check-") as top:
        runs, work, raw = (os.path.join(top, n) for n in ("runs", "work", "raw"))
        guide = os.path.join(top, "guide.md")
        open(guide, "w").write("A made-up guide.\n")
        env = dict(os.environ, KUNG_FU_RUNS=runs)
        import shutil
        binary = binary or shutil.which("ast-grep")
        if not binary:
            print("FAILED the fake server: no ast-grep was given, and none is on PATH")
            server.shutdown()
            return 1
        binary = os.path.abspath(binary)
        made = subprocess.run([sys.executable, os.path.join(HERE, "setup.py"), binary, work, "_bench/endpoint-check",
                               "guide", "T08", "--set", "first", "--variant", "1", "--closed", "--material", guide,
                               "--student", "endpoint"], env=env, capture_output=True, text=True)
        if made.returncode:
            print("FAILED the fake server: setup.py did not make the attempt: " + (made.stderr or made.stdout).strip())
            server.shutdown()
            return 1
        sent = subprocess.run([sys.executable, os.path.abspath(__file__), "send", "_bench/endpoint-check", "guide",
                               "T08", "--variant", "1", "--work", work, "--base-url",
                               f"http://127.0.0.1:{server.server_port}", "--model", "made-up", "--model-as", "a made-up model",
                               "--raw", raw,
                               "--extra", '{"chat_template_kwargs": {"reasoning_effort": "low"}}'],
                              env=env, capture_output=True, text=True)
        server.shutdown()
        kept = os.path.join(runs, "_bench", "endpoint-check", "guide", "T08", "v1")
        if sent.returncode:
            print("FAILED the fake server: send stopped: " + (sent.stderr or sent.stdout).strip())
            return 1
        record = json.load(open(os.path.join(kept, "record.json")))
        message = seen["body"]["messages"][-1]["content"]
        checks = [
            ("the answer is kept", open(os.path.join(kept, "answer.txt")).read() == "ast-grep run -p 'x' src\n"),
            ("the report is kept", open(os.path.join(kept, "report.md")).read() == "B. sure\n"),
            ("the reasoning is kept", open(os.path.join(kept, "reasoning.txt")).read() == "I think so.\n"),
            ("the server's tokens are kept", record["output_tokens"] == 45 and record["first_request_tokens"] == 321),
            ("the effort reached the server",
             seen["body"].get("chat_template_kwargs") == {"reasoning_effort": "low"} and record["effort"] == "low"),
            ("no temperature was sent", "temperature" not in seen["body"] and record["temperature"] == NOT_SENT),
            ("the message holds the request, task.md and the guide",
             message.startswith(open(os.path.join(kept, "request.md")).read().rstrip("\n"))
             and "FILE: task.md" in message and "FILE: guide.md" in message and "A made-up guide." in message
             and message.index("FILE: task.md") < message.index("FILE: guide.md")),
            ("sent.md is the message", open(os.path.join(kept, "sent.md")).read() == message),
            ("the address is not in the record", "127.0.0.1" not in json.dumps(record)),
            ("the model is named by --model-as", record["model"] == "a made-up model"),
            ("the usage is kept whole",
             (record.get("usage, as the server gave it") or {}).get("completion_tokens_details") == {"reasoning_tokens": 7}),
            ("the system message is recorded", "system message" in record and record["system message"] is None),
            ("the raw request is outside runs/", os.path.isfile(
                os.path.join(raw, "_bench", "endpoint-check", "guide", "T08", "v1", "request.json"))),
        ]
        again = subprocess.run([sys.executable, os.path.abspath(__file__), "send", "_bench/endpoint-check", "guide",
                                "T08", "--variant", "1", "--work", work, "--base-url", "http://127.0.0.1:9",
                                "--model", "made-up", "--model-as", "m", "--raw", raw], env=env, capture_output=True, text=True)
        checks.append(("a kept attempt is not sent again", again.returncode != 0 and "already kept" in again.stderr))
        other = subprocess.run([sys.executable, os.path.join(HERE, "setup.py"), binary, work, "_bench/endpoint-check",
                                "none", "T08", "--set", "first", "--variant", "1", "--closed", "--student",
                                "bench-subject-closed"], env=env, capture_output=True, text=True)
        refused = subprocess.run([sys.executable, os.path.abspath(__file__), "send", "_bench/endpoint-check", "none",
                                  "T08", "--variant", "1", "--work", work, "--base-url", "http://127.0.0.1:9",
                                  "--model", "made-up", "--model-as", "m", "--raw", raw], env=env, capture_output=True,
                                 text=True)
        checks.append(("an attempt set up for a subagent is not sent", other.returncode == 0 and refused.returncode != 0
                       and "bench-subject-closed" in refused.stderr))
        inside = subprocess.run([sys.executable, os.path.abspath(__file__), "send", "_bench/endpoint-check", "none",
                                 "T08", "--variant", "1", "--work", work, "--base-url", "http://127.0.0.1:9",
                                 "--model", "made-up", "--model-as", "m", "--raw", HERE], env=env, capture_output=True,
                                text=True)
        checks.append(("--raw inside the repository is refused", inside.returncode != 0 and "outside" in inside.stderr))
        for name, held in checks:
            print(("ok     " if held else "FAILED ") + name)
            bad += not held
    return bad


def make_parser():
    parser = argparse.ArgumentParser(description="Send a closed attempt to a model that gets one message.")
    sub = parser.add_subparsers(dest="go", required=True)
    for name, func in (("send", send), ("message", show)):
        one = sub.add_parser(name)
        one.set_defaults(func=func)
        one.add_argument("run", metavar="BOUT")
        one.add_argument("arm", metavar="STANCE")
        one.add_argument("task", metavar="KATA")
        one.add_argument("--variant", type=int, default=0)
        one.add_argument("--work", required=True, help="the work directory that was given to setup.py")
        if name == "send":
            one.add_argument("--base-url")
            one.add_argument("--model")
            one.add_argument("--api-key-env", metavar="VAR")
            one.add_argument("--via-claude", metavar="MODEL")
            one.add_argument("--extra", metavar="JSON")
            one.add_argument("--temperature", type=float)
            one.add_argument("--max-tokens", type=int)
            one.add_argument("--timeout", type=int, default=900)
            one.add_argument("--system", metavar="TEXT")
            one.add_argument("--raw", required=True, metavar="DIR", help="outside this repository")
            one.add_argument("--model-as", metavar="WORDS", help="the words that name the model in record.json")
    check = sub.add_parser("selfcheck")
    check.add_argument("binary", nargs="?", help="ast-grep, for setup.py; the one on PATH when none is given")
    check.set_defaults(func=selfcheck)
    return parser


def main():
    args = make_parser().parse_args()
    sys.exit(args.func(args) or 0)


if __name__ == "__main__":
    main()
