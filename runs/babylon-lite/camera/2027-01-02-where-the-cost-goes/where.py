#!/usr/bin/env python3
"""Where the tokens and the time of an attempt go. README.md beside it says what this can and cannot tell.

    where.py extract --raw DIR --tries DIR --out FILE   from raw streams: one line for each attempt, and no text
    where.py read                                       where the price of an attempt went, by stance
    where.py selfcheck

`extract` keeps numbers and the names of tools only. A call is named by its place in the attempt's kept
calls.json, which holds its words.
"""
import argparse, collections, glob, json, os, re, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "bench"))
import box as bench_box  # noqa: E402

KEPT = ("duration_ms", "duration_api_ms", "ttft_ms", "num_turns", "total_cost_usd", "usage")  # of a result event
HELD = ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens")


def numbers(value):
    """Every number of an event, and no words."""
    if isinstance(value, dict):
        return {k: n for k, v in value.items() if (n := numbers(v)) not in (None, {})}
    return value if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def take_apart(path):
    """One entry for each request of the model, in order: what the request held, when its first and last events
    came, what the model wrote, and what its calls gave back."""
    steps, by_id, by_call, results, others, call, waiting = [], {}, {}, [], {}, 0, []
    for e in bench_box.events(path):
        kind, when = e.get("type"), e.get("timestamp")
        said = e.get("message") if isinstance(e.get("message"), dict) else {}
        blocks = [b for b in said.get("content") or [] if isinstance(b, dict)] if isinstance(said.get("content"), list) else []
        if kind == "result":
            results.append(numbers({k: v for k, v in e.items() if k in KEPT}))
        elif kind == "assistant":
            mid = said.get("id") or f"none-{len(steps)}"
            if mid not in by_id:
                usage = said.get("usage") or {}
                by_id[mid] = {"held": sum(usage.get(k) or 0 for k in HELD), "first": when, "last": when, "wrote": [], "gave": [],
                              "reasoning ms": 0, "reasoning estimates": []}
                steps.append(by_id[mid])
            step = by_id[mid]
            step["last"] = when or step["last"]
            step["reasoning ms"] += e.get("thinking_duration_ms") or said.get("thinking_duration_ms") or 0
            step["reasoning estimates"] += waiting
            waiting = []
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
        elif e.get("subtype") == "thinking_tokens":  # running estimates, sent before the message that they belong to
            waiting.append([when, numbers({k: v for k, v in e.items() if k != "timestamp"})])
        else:
            name = f"{kind} {e.get('subtype') or ''}".strip()
            others[name] = others.get(name, 0) + 1
    return {"steps": steps, "results": results, "other events": others, "estimates after the last message": waiting}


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


# ------------------------------------------------------------------------------------------------- read

CAMERA = os.path.join(HERE, "..")
TRIALS = {"cost-trial.jsonl": "2026-12-31-cost-trial", "rely-trial.jsonl": "2027-01-01-rely-on-notes"}
# The library files that hold what a task's notes say. From each task's where.md, "What decides it".
DECIDES = {"A1": ["arc-rotate"], "A3": ["camera", "arc-rotate"], "B1": ["arc-rotate-controls", "arc-rotate"],
           "B2": ["arc-rotate-controls", "arc-rotate"], "B4": ["geospatial-camera", "geospatial-limits"],
           "B5": ["world-to-screen"], "C4": ["arc-rotate-interpolate", "damp"],
           "F1": ["free-camera-controls", "configurable-free-camera-controls"], "F2": ["free-camera", "free-camera-controls"],
           "G2": ["geospatial-camera"], "G3": ["geospatial-camera-fly", "geospatial-camera-controls"],
           "I1": ["arc-rotate-interpolate"], "K1": ["arc-rotate-controls", "arc-rotate-keyboard-controls"],
           "P1": ["arc-rotate-controls"]}
# The names that a task's notes are about. A look for one of them, outside the files above, may have been for the fact.
ABOUT = {"A1": r"ArcRotateCamera\b|ObservableVec3", "A3": r"get(?:View|Projection|ViewProjection)Matrix", "B1": r"setCameraLimits|RadiusLimit",
         "B2": r"angularSensibility", "B4": r"GeospatialLimits|pitchDisabledRadiusScale|pitchMax|EffectivePitch", "B5": r"ScreenProjectionResult|offscreen|clipped",
         "C4": r"interpolateArcRotateCamera|ArcRotateInterpolation|lerpAngleShortest", "F1": r"attachFreeControl|FreeControl|angularSensi",
         "F2": r"_yaw|_pitch|attachFreeControl", "G2": r"computeLocalBasis|[rR]ightHanded", "G3": r"flyGeospatialCameraToAsync",
         "I1": r"interpolateArcRotateCamera", "K1": r"[kK]eyboard", "P1": r"attachControl|inertial|pinch"}
# What a request was for. A request with calls of two kinds goes to the first of these that fits.
KINDS = ["write the answer", "write a test or a probe", "run something", "look where the note's fact is",
         "look up a name the note is about", "look up types and signatures", "read other library source", "find a file or a name in the library",
         "look at the app or the notes", "last message"]
LIBRARY = KINDS[3:8]
RUNS = re.compile(r"vitest run|(?:^|[;&|(]\s*|npx\s+|bin/|timeout \S+ )(?:vitest|tsc)\b(?!onfig)|(?:^|[;&|(]\s*|\s)node\s+(?!-v\b|--version)(?:-|\S+\.[mc]?js)")
START = "the request, before any step"


def kind_of(call, task):
    words, tool = json.dumps(call["input"]), call["tool"]
    command = call["input"].get("command") or ""
    path = call["input"].get("file_path") or ""
    writes = tool in ("Write", "Edit") or re.search(r"(?:cat|tee)\s*>+\s*\S|sed -i|<<\s*'?EOF", command)
    if writes:
        target = path or command
        return KINDS[1] if re.search(r"test|probe|check|tmp|TMPDIR|scratch|config|\.mjs", target, re.I) else KINDS[0]
    if RUNS.search(re.sub(r"(\b(?:e?grep|rg)\b[^|;&'\"]*)('[^']*'|\"[^\"]*\")", r"\1", command)):  # a searched word is not a command
        return KINDS[2]
    if any(re.search(rf"(?<![\w-]){re.escape(name)}\.(?:js|d\.ts)", words) for name in DECIDES[task]):
        return KINDS[3]
    other = [x for x in re.findall(r"([\w-]+)\.js\b", words) if x != "index"]
    library = "index.d.ts" in words or other or "@babylonjs" in words or "lib/" in words or "index.js" in words or "_chunks" in words
    if library and re.search(ABOUT[task], command or words):
        return KINDS[4]
    if "index.d.ts" in words:
        return KINDS[5]
    return KINDS[6] if other else KINDS[7] if library else KINDS[8]


def account(attempt, calls, task):
    """Each request's share of the price: what the model wrote, and what the request added to all later ones.
    Returns {kind: {"price", "reasoning", "written", "came back", "ms", "requests"}}, and the whole price."""
    steps, out = attempt["steps"], collections.defaultdict(collections.Counter)
    usage = [r["usage"] for r in attempt["results"]]
    total, thought = sum(u["output_tokens"] for u in usage), sum(u["output_tokens_details"]["thinking_tokens"] for u in usage)
    guess = [sum(e[1]["estimated_tokens_delta"] for e in s["reasoning estimates"]) for s in steps]
    chars = [sum(w[1] for w in s["wrote"] if w[0] != "reasoning") for s in steps]
    last = len(steps) - 1
    out[START]["price"] = steps[0]["held"] * (2 + 0.1 * last)
    for k, s in enumerate(steps):
        named = [kind_of(calls[w[2]], task) for w in s["wrote"] if w[0] == "call"]
        kind = min(named, key=KINDS.index) if named else KINDS[-1]
        reasoning = thought * guess[k] / (sum(guess) or 1)
        written = (total - thought) * chars[k] / (sum(chars) or 1)
        grew = max(steps[k + 1]["held"] - s["held"], 0) if k < last else 0
        row = out[kind]
        row["reasoning"] += reasoning
        row["written"] += written
        row["came back"] += max(grew - reasoning - written, 0)
        row["requests"] += 1
        row["reasoning ms"] += s["reasoning ms"]
        row["price"] += 5 * (reasoning + written) + (grew * (2 + 0.1 * (last - k - 1)) if k < last else 0)
        row["price of reasoning"] += 5 * reasoning + (min(reasoning, grew) * (2 + 0.1 * (last - k - 1)) if k < last else 0)
    return out, sum(r["price"] for r in out.values())


def load():
    for name, trial in TRIALS.items():
        for line in open(os.path.join(HERE, name), encoding="utf-8"):
            attempt = json.loads(line)
            stance, task, n = attempt["attempt"].split("/")
            at = os.path.join(CAMERA, trial, "tries", stance, task, n)
            yield trial, stance, task, n, attempt, json.load(open(os.path.join(at, "calls.json"))), json.load(open(os.path.join(at, "record.json")))


def group(stance):
    """The stances that the README puts together: three had no notes, and two were Opus."""
    return "none" if stance in ("none", "package-a", "package-b") else "opus" if stance.startswith("opus") else stance


def means(rows):
    """The mean price of an attempt by kind, for rows of (account, whole price, attempt, kinds, task)."""
    return {k: sum(r[0][k]["price"] for r in rows if k in r[0]) / len(rows) for k in [START, *KINDS]}


def read(args):
    table, off = collections.defaultdict(list), []
    for trial, stance, task, n, attempt, calls, record in load():
        out, whole = account(attempt, calls, task)
        off.append((whole / record["price"], f"{stance}/{task}/{n}"))
        row = (out, whole, attempt, [kind_of(c, task) for c in calls], task)
        table[group(stance)].append(row)
        table[f"{trial[5:10]} {stance}"].append(row)
    off.sort()
    print(f"price rebuilt here over the record's: {off[0]} to {off[-1]}, median {off[len(off) // 2][0]:.3f}\n")
    for key, rows in table.items():
        n, whole, mean = len(rows), sum(r[1] for r in rows) / len(rows), means(rows)
        print(f"{key}: {n} attempts, price {whole:,.0f}")
        for kind in [START, *KINDS]:
            m = {k: sum(r[0][kind][k] for r in rows if kind in r[0]) / n for k in ("reasoning", "written", "came back", "requests", "reasoning ms")}
            print(f"  {kind:38}{mean[kind]:>9,.0f}{mean[kind] / whole:>6.0%}   reasoning {m['reasoning']:>6,.0f}  written {m['written']:>6,.0f}"
                  f"  came back {m['came back']:>7,.0f}  requests {m['requests']:>4.1f}  reasoning {m['reasoning ms'] / 1000:>5.1f} s")
        thought = sum(r[0][k]["price of reasoning"] for r in rows for k in r[0]) / n
        ms = {k: sum(x[k] for r in rows for x in r[2]["results"]) for k in ("duration_ms", "duration_api_ms")}
        opened = [r for r in rows if KINDS[3] in r[3]]
        first = [r for r in opened if KINDS[0] not in r[3] or r[3].index(KINDS[3]) < r[3].index(KINDS[0])]
        print(f"  {'(all reasoning)':38}{thought:>9,.0f}{thought / whole:>6.0%}   of the time {sum(s['reasoning ms'] for r in rows for s in r[2]['steps']) / ms['duration_ms']:.0%}")
        print(f"  time outside the model {1 - ms['duration_api_ms'] / ms['duration_ms']:.0%}; {ms['duration_ms'] / n / 1000:.0f} s an attempt")
        print(f"  opened the file that holds the note's fact: {len(opened)} of {n}, before writing the answer: {len(first)}\n")
    told = table["01-01 rely"]
    for stance in ("none", "picked"):
        mean, less = means(table[f"01-01 {stance}"]), means(told)
        print(f"rely beside {stance}, same trial: {sum(mean.values()) - sum(less.values()):,.0f} less")
        for kind in [START, *KINDS]:
            print(f"  {kind:38}{mean[kind] - less[kind]:>9,.0f}")
    print("\nrely, calls into the library:", ", ".join(f"{r[4]} {sum(k in LIBRARY for k in r[3])}" for r in told if r[4] in ("P1", "I1")))


def selfcheck(_):
    made = [
        {"type": "system", "subtype": "init"},
        {"type": "system", "subtype": "thinking_tokens", "timestamp": "0", "session_id": "secret", "estimate": 9},
        {"type": "assistant", "timestamp": "a", "thinking_duration_ms": 40, "message": {"id": "1", "usage": {"input_tokens": 2, "cache_read_input_tokens": 8},
                                                            "content": [{"type": "thinking", "thinking": "", "signature": "xyz"}]}},
        {"type": "assistant", "timestamp": "b", "message": {"id": "1", "usage": {"input_tokens": 2, "cache_read_input_tokens": 8},
                                                            "content": [{"type": "tool_use", "id": "t", "name": "Bash", "input": {"command": "ls"}}]}},
        {"type": "user", "timestamp": "c", "message": {"content": [{"type": "tool_result", "tool_use_id": "t", "content": "four"}]}},
        {"type": "assistant", "message": {"id": "2", "usage": {"input_tokens": 30}, "content": [{"type": "text", "text": "secret"}]}},
        {"type": "result", "duration_ms": 5, "result": "secret", "usage": {"output_tokens": 7}, "some_new_field": {"secret": 1}}]
    with tempfile.NamedTemporaryFile("w", suffix=".jsonl", delete=False) as f:
        f.write("\n".join(json.dumps(e) for e in made))
    got = take_apart(f.name)
    os.remove(f.name)
    assert [s["held"] for s in got["steps"]] == [10, 30] and "secret" not in json.dumps(got)
    assert got["steps"][0] == {"held": 10, "first": "a", "last": "b", "wrote": [["reasoning", 0, 3], ["call", 17, 0, "Bash"]],
                               "gave": [[0, 4, "c"]], "reasoning ms": 40, "reasoning estimates": [["0", {"estimate": 9}]]}, got
    assert got["results"] == [{"duration_ms": 5, "usage": {"output_tokens": 7}}]
    for command, kind in {"grep -n 'vitest|tsc' package.json": 8, "ls node_modules/.bin | grep -E \"^(vitest|tsc)$\"": 8, "node --version": 8,
                          "cd app && npx tsc --noEmit": 2, "node -e 'x'": 2, "cat > src/a.ts <<'EOF'": 0, "cat > src/a.test.ts <<'EOF'": 1,
                          "sed -n 1,9p lib/camera/geospatial-camera.js": 3, "cat lib/math/vec.js": 6, "grep -n Vec3 index.d.ts": 5,
                          "grep -n rightHanded index.d.ts": 4, "ls node_modules/@babylonjs/lite": 7}.items():
        assert kind_of({"tool": "Bash", "input": {"command": command}}, "G2") == KINDS[kind], (command, kind)
    use = {"usage": {"output_tokens": 30, "output_tokens_details": {"thinking_tokens": 20}}}
    step = {"reasoning ms": 0, "reasoning estimates": [["0", {"estimated_tokens_delta": 5}]]}
    small = {"results": [use], "steps": [{**step, "held": 100, "wrote": [["call", 10, 0, "Bash"]]}, {**step, "held": 150, "wrote": [["text", 10]]}]}
    out, whole = account(small, [{"tool": "Bash", "input": {"command": "ls"}}], "G2")
    assert round(whole, 6) == 100 * 2 + 50 * 2 + 100 * 0.1 + 30 * 5 and out[START]["price"] == 100 * 2.1, whole
    print("selfcheck: ok")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    subs = parser.add_subparsers(dest="what", required=True)
    one = subs.add_parser("extract")
    for name in ("--raw", "--tries", "--out"):
        one.add_argument(name, required=True)
    one.set_defaults(run=extract)
    one = subs.add_parser("read")
    one.set_defaults(run=read)
    subs.add_parser("selfcheck").set_defaults(run=selfcheck)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
