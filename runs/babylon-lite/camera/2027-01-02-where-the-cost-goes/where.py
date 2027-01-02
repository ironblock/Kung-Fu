#!/usr/bin/env python3
"""Where the tokens and the time of an attempt go. README.md beside it says what this can and cannot tell.

    where.py extract --raw DIR --tries DIR --out FILE   from raw streams: one line for each attempt, and no text
    where.py selfcheck

`extract` keeps numbers and the names of tools only. A call is named by its place in the attempt's kept
calls.json, which holds its words.
"""
import argparse, glob, json, os, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "bench"))
import box as bench_box  # noqa: E402

HELD = ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens")


def numbers(value):
    """Every number of an event, and no words."""
    if isinstance(value, dict):
        return {k: n for k, v in value.items() if (n := numbers(v)) not in (None, {})}
    return value if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def take_apart(path):
    """One entry for each request of the model, in order: what the request held, when its first and last events
    came, what the model wrote, and what its calls gave back."""
    steps, by_id, by_call, results, others, call = [], {}, {}, [], {}, 0
    for e in bench_box.events(path):
        kind, when = e.get("type"), e.get("timestamp")
        said = e.get("message") if isinstance(e.get("message"), dict) else {}
        blocks = [b for b in said.get("content") or [] if isinstance(b, dict)] if isinstance(said.get("content"), list) else []
        if kind == "result":
            results.append(numbers({k: v for k, v in e.items() if k != "modelUsage"}))
        elif kind == "assistant":
            mid = said.get("id") or f"none-{len(steps)}"
            if mid not in by_id:
                usage = said.get("usage") or {}
                by_id[mid] = {"held": sum(usage.get(k) or 0 for k in HELD), "first": when, "last": when, "wrote": [], "gave": []}
                steps.append(by_id[mid])
            step = by_id[mid]
            step["last"] = when or step["last"]
            for b in blocks:
                if b.get("type") in ("thinking", "redacted_thinking"):
                    step["wrote"].append(["reasoning", len(b.get("thinking") or ""), len(b.get("signature") or b.get("data") or "")])
                elif b.get("type") == "text":
                    step["wrote"].append(["text", len(b.get("text") or "")])
                elif b.get("type") == "tool_use":
                    step["wrote"].append(["call", len(json.dumps(b.get("input") or {}, ensure_ascii=False)), call, b.get("name")])
                    by_call[b.get("id")] = (step, call)
                    call += 1
        elif kind == "user":
            for b in blocks:
                if b.get("type") == "tool_result" and b.get("tool_use_id") in by_call:
                    step, n = by_call[b["tool_use_id"]]
                    step["gave"].append([n, len(bench_box.result_text(b)), when])
                else:
                    others["user " + str(b.get("type"))] = others.get("user " + str(b.get("type")), 0) + 1
        else:
            name = f"{kind} {e.get('subtype') or ''}".strip()
            others[name] = others.get(name, 0) + 1
    return {"steps": steps, "results": results, "other events": others}


def extract(args):
    lines = []
    for made in sorted(glob.glob(os.path.join(args.tries, "*", "*", "*", "record.json"))):
        stance, task, n = made.split(os.sep)[-4:-1]
        raws = sorted(glob.glob(os.path.join(args.raw, stance, task, f"{n}-*.jsonl")))
        if not raws:
            sys.exit(f"no stream for {stance}/{task}/{n}")
        out = take_apart(raws[-1])
        kept = json.load(open(os.path.join(os.path.dirname(made), "calls.json")))
        named = [w[3] for s in out["steps"] for w in s["wrote"] if w[0] == "call"]
        if named != [c["tool"] for c in kept]:
            sys.exit(f"{stance}/{task}/{n}: the stream's calls are not those of calls.json")
        lines.append(json.dumps({"attempt": f"{stance}/{task}/{n}", **out}, separators=(",", ":")))
    with open(args.out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(len(lines), "attempts,", os.path.getsize(args.out), "bytes")


def selfcheck(_):
    made = [
        {"type": "system", "subtype": "init"},
        {"type": "assistant", "timestamp": "a", "message": {"id": "1", "usage": {"input_tokens": 2, "cache_read_input_tokens": 8},
                                                            "content": [{"type": "thinking", "thinking": "", "signature": "xyz"}]}},
        {"type": "assistant", "timestamp": "b", "message": {"id": "1", "usage": {"input_tokens": 2, "cache_read_input_tokens": 8},
                                                            "content": [{"type": "tool_use", "id": "t", "name": "Bash", "input": {"command": "ls"}}]}},
        {"type": "user", "timestamp": "c", "message": {"content": [{"type": "tool_result", "tool_use_id": "t", "content": "four"}]}},
        {"type": "assistant", "message": {"id": "2", "usage": {"input_tokens": 30}, "content": [{"type": "text", "text": "secret"}]}},
        {"type": "result", "duration_ms": 5, "result": "secret", "usage": {"output_tokens": 7}}]
    with tempfile.NamedTemporaryFile("w", suffix=".jsonl", delete=False) as f:
        f.write("\n".join(json.dumps(e) for e in made))
    got = take_apart(f.name)
    os.remove(f.name)
    assert [s["held"] for s in got["steps"]] == [10, 30] and "secret" not in json.dumps(got)
    assert got["steps"][0] == {"held": 10, "first": "a", "last": "b", "wrote": [["reasoning", 0, 3], ["call", 17, 0, "Bash"]],
                               "gave": [[0, 4, "c"]]}, got
    assert got["results"] == [{"duration_ms": 5, "usage": {"output_tokens": 7}}]
    print("selfcheck: ok")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    subs = parser.add_subparsers(dest="what", required=True)
    one = subs.add_parser("extract")
    for name in ("--raw", "--tries", "--out"):
        one.add_argument(name, required=True)
    one.set_defaults(run=extract)
    subs.add_parser("selfcheck").set_defaults(run=selfcheck)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
