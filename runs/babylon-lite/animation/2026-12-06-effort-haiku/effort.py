#!/usr/bin/env python3
"""What the note of this run needs and `box.py` does not print. It changes no file.

    effort.py first     the first group: did the setting change anything (rule 7), and what the rest will cost (rule 13)
    effort.py counts    each arm's passes by drill, by kind, and with and without the drills the ceiling failed
    effort.py rule      the rule that compares, for each pair README.md fixes (rules 2, 3, 4, 6 and 10)
    effort.py cost      the rule for output tokens (rule 8)
    effort.py models [RUN ...]
                        how many model identifiers the raw streams of the Haiku tries name; it prints counts
                        and never an identifier

Written by Claude Fable 5.2 on 2026-12-06, while the first group was being sent and before any of its
tries was graded or read. `models` was added on 2026-12-07 by Claude Opus 5.5, after the run's third
review, and changed on 2026-12-10 to read both tallies and to count the lines it cannot read. The raw
streams are kept outside the repository, where `box.py` writes them, and no model identifier may go into
the repository, so it says how many identifiers there are and not what they are.

Every count but `models` is made from each try's `setup.json`, `record.json` and `grade.json`. The rule that compares is
`bench/rule.py`'s `passes_rule`, the function `box.py compare` asks, with its seed and its number of draws.

By rule 9 of README.md a try that has no kept result after three launches is a failure of its drill, and a
spoiled try is a failure of its drill; `rule` then gives the answer with such tries left out beside it. A try
with no kept result and fewer than three launches is not counted, and each command says how many there are.

The rule for output tokens is the first ladder's (`runs/babylon-lite/camera/2026-11-17-effort-ladder/ladder.py`,
`cost_rule`), copied here: the first arm's output tokens a try, summed over the drills, over the second's; the
drills drawn again; the size that matters a fifth.
"""
import glob
import json
import os
import random
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "..", "bench"))
import rule  # noqa: E402

RUN = json.load(open(os.path.join(HERE, "run.json"), encoding="utf-8"))
TASKS = RUN["tasks"]
ARMS = list(RUN["arms"])
CEILING_FAILED = ("AM1", "AM6")          # README.md, "What was checked before any Haiku try"
KINDS = ("AG", "AM", "AP")
FIRST_GROUP = [t for t in TASKS if t.startswith("AG")]
FIFTH = 0.2
LAUNCHES = 3


def tries_of(arm):
    """task -> list of {"n", "state", "passed", "out", "spoiled"}; state is kept, failed-to-run or waiting."""
    out = {}
    for task in TASKS:
        rows = []
        for n in range(1, RUN["arms"][arm]["tries"] + 1):
            place = os.path.join(HERE, "tries", arm, task, str(n))
            setup = json.load(open(os.path.join(place, "setup.json"), encoding="utf-8"))
            row = {"n": n, "state": "waiting", "passed": False, "out": 0, "spoiled": False, "graded": False}
            record = os.path.join(place, "record.json")
            if os.path.isfile(record):
                kept = json.load(open(record, encoding="utf-8"))
                row.update(state="kept", out=kept["tokens"]["output"], spoiled=bool(kept.get("spoiled")),
                           model=kept.get("model"))
                grade = os.path.join(place, "grade.json")
                if os.path.isfile(grade):
                    row.update(graded=True, passed=bool(json.load(open(grade, encoding="utf-8"))["passed"]))
            elif setup.get("launches", 0) >= LAUNCHES:
                row["state"] = "no result after three launches"
            rows.append(row)
        out[task] = rows
    return out


def passes(arm_tries, tasks, leave_out_spoiled=False):
    """task -> list of True/False, for the rule. A try that is waiting is not in it."""
    out = {}
    for task in tasks:
        marks = []
        for t in arm_tries[task]:
            if t["state"] == "waiting" or (t["state"] == "kept" and not t["graded"]):
                continue
            if leave_out_spoiled and (t["spoiled"] or t["state"] != "kept"):
                continue
            marks.append(t["state"] == "kept" and t["passed"] and not t["spoiled"])
        if marks:
            out[task] = marks
    return out


def state_line(arm, arm_tries):
    flat = [t for task in TASKS for t in arm_tries[task]]
    return (f"{arm}: kept {sum(t['state'] == 'kept' for t in flat)}, graded {sum(t['graded'] for t in flat)}, "
            f"waiting {sum(t['state'] == 'waiting' for t in flat)}, "
            f"no result after three launches {sum(t['state'].startswith('no result') for t in flat)}, "
            f"spoiled {sum(t['spoiled'] for t in flat)}")


def first():
    low, top = tries_of("names-low"), tries_of("names-max")
    groups = {}
    for name, arm in (("names-low", low), ("names-max", top)):
        kept = [t for task in FIRST_GROUP for t in arm[task] if t["state"] == "kept"]
        groups[name] = kept
        print(f"{name}: {len(kept)} of {3 * len(FIRST_GROUP)} tries of the first group kept; output a try: "
              f"median {statistics.median(t['out'] for t in kept):,.0f}, mean {statistics.mean(t['out'] for t in kept):,.0f}")
    m_low = statistics.median(t["out"] for t in groups["names-low"])
    m_top = statistics.median(t["out"] for t in groups["names-max"])
    within = abs(m_top - m_low) <= FIFTH * m_low
    print(f"Rule 7: the median at `max` is {m_top / m_low:.2f} of the median at `low`. "
          + ("WITHIN A FIFTH: the setting is taken as doing nothing here. Stop." if within
             else "Not within a fifth: the setting changes what a try writes. Go on."))
    rest = {"low": 3 * 72 - len(groups["names-low"]), "max": 2 * 72 - len(groups["names-max"])}
    mean = {"low": statistics.mean(t["out"] for t in groups["names-low"]),
            "max": statistics.mean(t["out"] for t in groups["names-max"])}
    for step in ("low", "max"):
        print(f"Rule 13: {rest[step]} tries are still to send at `{step}`; at {mean[step]:,.0f} output tokens a try "
              f"that is {rest[step] * mean[step]:,.0f}")
    print(f"         in all {sum(rest[s] * mean[s] for s in rest):,.0f} output tokens, if a try with the notes "
          "writes what a try without them writes")


def counts():
    for arm in ARMS:
        arm_tries = tries_of(arm)
        print(state_line(arm, arm_tries))
    print()
    print("drill".ljust(8) + "".join(a.rjust(14) for a in ARMS))
    table = {arm: tries_of(arm) for arm in ARMS}
    for task in TASKS:
        cells = []
        for arm in ARMS:
            done = [t for t in table[arm][task] if t["state"] != "waiting" and (t["graded"] or t["state"] != "kept")]
            cells.append(f"{sum(t['passed'] and not t['spoiled'] for t in done)} of {len(done)}".rjust(14))
        print((task + (" *" if task in CEILING_FAILED else "")).ljust(8) + "".join(cells))
    print("* the ceiling failed this drill three times")

    def total(tasks):
        cells = []
        for arm in ARMS:
            done = [t for task in tasks for t in table[arm][task]
                    if t["state"] != "waiting" and (t["graded"] or t["state"] != "kept")]
            cells.append(f"{sum(t['passed'] and not t['spoiled'] for t in done)} of {len(done)}".rjust(14))
        return "".join(cells)
    print("all 24".ljust(8) + total(TASKS))
    print("the 22".ljust(8) + total([t for t in TASKS if t not in CEILING_FAILED]))
    for kind in KINDS:
        print(kind.ljust(8) + total([t for t in TASKS if t.startswith(kind)]))
    print()
    print("arm".ljust(14) + "output: sum".rjust(14) + "median a try".rjust(14) + "mean a try".rjust(12)
          + "a passed try".rjust(14) + "tasks all passed".rjust(18) + "none passed".rjust(13) + "  models")
    for arm in ARMS:
        kept = [t for task in TASKS for t in table[arm][task] if t["state"] == "kept"]
        if not kept:
            continue
        won = sum(t["passed"] for t in kept)
        every = sum(all(t["passed"] for t in table[arm][task]) for task in TASKS)
        none = sum(not any(t["passed"] for t in table[arm][task]) for task in TASKS)
        spent = sum(t["out"] for t in kept)
        print(arm.ljust(14) + f"{spent:,}".rjust(14) + f"{statistics.median(t['out'] for t in kept):,.0f}".rjust(14)
              + f"{spent / len(kept):,.0f}".rjust(12) + (f"{spent / won:,.0f}" if won else "no pass").rjust(14)
              + str(every).rjust(18) + str(none).rjust(13) + "  " + ", ".join(sorted({str(t.get('model')) for t in kept})))


ASKED = [("Rule 2, one arm twice. If the rule says \"shown\" here, nothing it says below counts.",
          [("merged-low", "merged-low-b")]),
         ("Rule 4, are the passes kept at `low`.", [("merged-low", "merged-max")]),
         ("Rule 3, is the gain shown at a step.", [("merged-low", "names-low"), ("merged-max", "names-max")]),
         ("The arms without notes, one step against the other.", [("names-low", "names-max")])]
if "merged-medium" in ARMS:  # sent by rule 5, added 2026-12-07
    ASKED += [("Rule 5: rule 4 asked of `medium`, are the passes kept there.", [("merged-medium", "merged-max")]),
              ("Rule 3 at `medium`.", [("merged-medium", "names-medium")]),
              ("`medium` against `low`, with notes and without. Not asked by a rule; reported.",
               [("merged-medium", "merged-low"), ("names-medium", "names-low")])]


def ask(table, tasks, leave_out_spoiled=False):
    for words, pairs in ASKED:
        print(words)
        for x, y in pairs:
            one = passes(table[x], tasks, leave_out_spoiled)
            other = passes(table[y], tasks, leave_out_spoiled)
            if len(set(one) & set(other)) < 2:
                print(f"  {x:13s} against {y:13s} not both kept and graded")
                continue
            mean, low, high, answer, up, down = rule.passes_rule(one, other, random.Random(rule.SEED), RUN["matters"])
            print(f"  {x:13s} against {y:13s} {mean:+.2f} ({low:+.2f} to {high:+.2f}); drills {len(set(one) & set(other))}, "
                  f"{up} up and {down} down: {answer}")


def rule_command():
    table = {arm: tries_of(arm) for arm in ARMS}
    for arm in ARMS:
        print(state_line(arm, table[arm]))
    blocks = [("All 24 drills. This block decides.", TASKS),
              ("The 22 drills the ceiling passed. Given beside the first, by rule 11.",
               [t for t in TASKS if t not in CEILING_FAILED])]
    blocks += [(f"The eight `{kind}` drills alone. Reported, by rule 10.", [t for t in TASKS if t.startswith(kind)])
               for kind in KINDS]
    for words, tasks in blocks:
        print()
        print(words)
        ask(table, tasks)
    if any(t["spoiled"] or t["state"].startswith("no result") for a in ARMS for task in TASKS for t in table[a][task]):
        print()
        print("All 24 drills, with spoiled tries and tries with no result left out. It decides nothing.")
        ask(table, TASKS, leave_out_spoiled=True)


def cost_rule(first_arm, second, rng, matters=FIFTH):
    names = sorted(set(first_arm) & set(second))
    pairs = [(first_arm[t], second[t]) for t in names]
    share = sum(a for a, _ in pairs) / sum(b for _, b in pairs)
    drawn = []
    for _ in range(rule.DRAWS):
        pick = [pairs[rng.randrange(len(pairs))] for _ in pairs]
        drawn.append(sum(a for a, _ in pick) / sum(b for _, b in pick))
    low, high = rule.interval(drawn)
    if share <= 1 - matters and high < 1:
        answer = "shown: the first spends less"
    elif share >= 1 + matters and low > 1:
        answer = "shown: the first spends more"
    elif low > 1 - matters and high < 1 + matters:
        answer = "no difference as large as a fifth"
    else:
        answer = "cannot tell"
    return share, low, high, answer


def a_try(arm_tries):
    out = {}
    for task in TASKS:
        kept = [t for t in arm_tries[task] if t["state"] == "kept"]
        if kept:
            out[task] = sum(t["out"] for t in kept) / len(kept)
    return out


def cost():
    table = {arm: tries_of(arm) for arm in ARMS}
    asked = [("Rule 8 on one arm twice. If it says \"shown\" here, nothing it says below counts.",
              [("merged-low", "merged-low-b")]),
             ("Does `low` spend less.", [("merged-low", "merged-max"), ("names-low", "names-max")]),
             ("A step's arm with notes against its arm without.", [("merged-low", "names-low"), ("merged-max", "names-max")])]
    if "merged-medium" in ARMS:
        asked += [("Does `medium` spend less than `max`, and more than `low`.",
                   [("merged-medium", "merged-max"), ("names-medium", "names-max"), ("merged-medium", "merged-low")]),
                  # Added 2026-12-07, after the run's second review: rule 8 asks each step's pair, and this one was left out.
                  ("`medium`'s arm with notes against its arm without.", [("merged-medium", "names-medium")])]
    print("Output tokens a try: the first arm's over the second's, summed over the drills. The size that matters is a fifth.")
    for words, pairs in asked:
        print(words)
        for x, y in pairs:
            one, other = a_try(table[x]), a_try(table[y])
            both = sorted(set(one) & set(other))
            if len(both) < 2:
                print(f"  {x:13s} against {y:13s} not both kept")
                continue
            share, low, high, answer = cost_rule(one, other, random.Random(rule.SEED))
            print(f"  {x:13s} against {y:13s} {share:.2f} ({low:.2f} to {high:.2f}); drills {len(both)}; a try "
                  f"{sum(one[k] for k in both) / len(both):,.0f} against {sum(other[k] for k in both) / len(both):,.0f}: {answer}")


def raw_root():
    """Where `box.py` writes each try's stream, outside the repository: `bench/box.local.json`'s "raw", or
    /home/raw, as `box.py` takes it."""
    local = os.path.join(HERE, "..", "..", "..", "..", "bench", "box.local.json")
    try:
        with open(local, encoding="utf-8") as f:
            raw = json.load(f).get("raw")
    except (OSError, ValueError, AttributeError):
        raw = None
    return raw if isinstance(raw, str) and raw else "/home/raw"


HAIKU_RUNS = (os.path.basename(HERE), "2026-11-15-camera-notes", "2026-11-15-camera-union")


def named_models(event):
    """Each model identifier an event of a stream names: a `system` event's `model`, a message's `model`, the
    `model` of the message a `stream_event` carries, and, in a `result` event's two tallies, `modelUsage` and
    `model_usage_since_last_result`, each key and each `canonicalModel` under it."""
    found = set()
    message = event.get("message")
    inner = event.get("event")
    tallies = [tally for tally in (event.get("modelUsage"), event.get("model_usage_since_last_result"))
               if isinstance(tally, dict)]
    for name in (event.get("model") if event.get("type") == "system" else None,
                 message.get("model") if isinstance(message, dict) else None,
                 inner.get("message", {}).get("model") if isinstance(inner, dict)
                 and isinstance(inner.get("message"), dict) else None,
                 *(key for tally in tallies for key in tally),
                 *(entry.get("canonicalModel") for tally in tallies for entry in tally.values()
                   if isinstance(entry, dict))):
        if isinstance(name, str) and name:
            found.add(name)
    return found


def models(runs):
    """For each run: its streams, those that name a Haiku model, those that name two model identifiers or
    more, and the lines that are not one JSON value each. Then the number of distinct model identifiers among
    the streams that name a Haiku model, across all the runs."""
    raw = raw_root()
    if not os.path.isdir(raw):
        sys.exit(f"no folder of raw streams at {raw}: `box.py` writes them there, outside the repository")
    haiku_names = set()
    for run in runs:
        streams = sorted(glob.glob(os.path.join(raw, run, "*", "*", "*", "record.jsonl")))
        haiku = two = unread = 0
        for stream in streams:
            names = set()
            for line in open(stream, encoding="utf-8", errors="replace"):
                try:
                    event = json.loads(line)
                except ValueError:
                    unread += bool(line.strip())
                    continue
                if not isinstance(event, dict):
                    continue
                names |= named_models(event)
            two += len(names) > 1
            if any("haiku" in name.lower() for name in names):
                haiku += 1
                haiku_names |= names
        print(f"{run}: {len(streams)} streams; {haiku} name a Haiku model; {two} name two model identifiers or more; "
              f"{unread} lines could not be read")
    print(f"Distinct model identifiers in the streams that name a Haiku model, across these runs: {len(haiku_names)}")


if __name__ == "__main__":
    commands = {"first": first, "counts": counts, "rule": rule_command, "cost": cost}
    if sys.argv[1:2] == ["models"]:
        models(sys.argv[2:] or HAIKU_RUNS)
    elif len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit(__doc__)
    else:
        commands[sys.argv[1]]()
