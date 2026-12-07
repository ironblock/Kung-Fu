#!/usr/bin/env python3
"""What the note of this run needs and `box.py` does not print.

    glossary.py counts          each arm's tries right on listed, on unlisted and whole, by drill; and each thing's share
    glossary.py rule            the rule that compares: the arm run twice first, then each pair, on listed and on unlisted
    glossary.py cost            output tokens and dollars, by arm
    glossary.py sort [--write]  whose each failed try is, by the rule of README.md; --write writes each whose.txt

`counts` and `rule` take `--as read`, `--as close` or `--as kept` (added 2026-12-07, after the entries were read):
    read    the check's verdicts with the rulings of `readers.json` that are sure
    close   those, and the close calls given to the writer
    kept    as `read`, and a thing also counts as right when the entry holds none of its three other words,
            whether or not it holds the name

Written by Claude Fable 5.2 on 2026-12-07, before any Haiku try was sent.

Every count is made from each try's `setup.json`, `record.json` and `grade.json`. A check has one case for each of
the drill's four things, marked [listed] or [unlisted], one for the facts and one for the form. The measures:

    listed     both things the message named by a listed word are right
    unlisted   both things the message named by an unlisted word are right
    whole      every case passed: the grade `box.py` gives

A try that is kept and graded counts. A spoiled try counts as a failure. A try not yet kept or graded is left out,
and each command says how many there are.

`sort` reads `readers.json` beside this file, if it is there:
    {"the test's": ["arm/drill/n", ...],      tries where a reader found the check at fault
     "fits": {"drill": ["name", ...]},        in the `defs` arm: the things whose definition a reader judged, before
                                              the tries, to fit the message's word plainly
     "rulings": {"sure": {"arm/drill/n": {"name" or "facts": "passed" or "failed"}}, "close": {the same}}}
"""
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "bench"))
sys.path.insert(0, os.path.join(HERE, "set"))
import rule  # noqa: E402
import build  # noqa: E402

RUN = json.load(open(os.path.join(HERE, "run.json"), encoding="utf-8"))
DRILLS = {d["id"]: d for d in build.drills()}
ARMS = list(RUN["arms"])
MEASURES = ("listed", "unlisted", "whole")
AS = sys.argv[sys.argv.index("--as") + 1] if "--as" in sys.argv else "check"
READERS = os.path.join(HERE, "readers.json")
READERS = json.load(open(READERS, encoding="utf-8")) if os.path.isfile(READERS) else {}
TERMS = build.by_name()


def as_read(arm, drill, n, each, place):
    """The check's verdicts for one try, changed as `--as` asks."""
    if AS == "check":
        return each
    each = dict(each)
    rulings = dict(READERS.get("rulings", {}).get("sure", {}).get(f"{arm}/{drill}/{n}", {}))
    if AS == "close":
        rulings.update(READERS.get("rulings", {}).get("close", {}).get(f"{arm}/{drill}/{n}", {}))
    entry = os.path.join(place, "app", "log", "entry.md")
    text = open(entry, encoding="utf-8").read() if os.path.isfile(entry) else None
    for name in each:
        found = re.search(r"thing: (.+?) \[", name)
        key = found.group(1) if found else name.split(" ", 1)[1].split(":")[0]
        if key in rulings:
            each[name] = rulings[key]
        elif AS == "kept" and found and text is not None and each[name] != "passed":
            if not any(re.search(p, text, re.IGNORECASE) for _, p in TERMS[key]["words"]):
                each[name] = "passed"
    return each


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def tries_of(arm):
    """drill -> [{"n", "place", "each", "listed", "unlisted", "whole", "out", "cost", "spoiled"}], kept and graded only."""
    out, waiting = {}, 0
    for drill in DRILLS:
        rows = []
        for n in range(1, RUN["arms"][arm]["tries"] + 1):
            place = os.path.join(HERE, "tries", arm, drill, str(n))
            record, grade = os.path.join(place, "record.json"), os.path.join(place, "grade.json")
            if not (os.path.isfile(record) and os.path.isfile(grade)):
                waiting += 1
                continue
            kept, graded = load(record), load(grade)
            each = as_read(arm, drill, n, graded.get("each") or {}, place)
            spoiled = bool(kept.get("spoiled"))

            def right(kind):
                marks = [state == "passed" for name, state in each.items() if f"[{kind}]" in name]
                return len(marks) == 2 and all(marks) and not spoiled

            things = {re.search(r"thing: (.+?) \[", name).group(1): state == "passed"
                      for name, state in each.items() if " thing: " in name}
            rows.append({"n": n, "place": place, "each": each, "things": things, "listed": right("listed"),
                         "unlisted": right("unlisted"), "whole": bool(each) and all(state == "passed" for state in each.values()) and not spoiled,
                         "out": kept["tokens"]["output"], "spoiled": spoiled,
                         "cost": kept.get("cost in dollars, as the stream reports it") or 0})
        if rows:
            out[drill] = rows
    return out, waiting


def marks(arm_tries, measure):
    return {drill: [t[measure] for t in rows] for drill, rows in arm_tries.items()}


def counts():
    table = {arm: tries_of(arm) for arm in ARMS}
    for measure in MEASURES:
        print(f"\nTries right on `{measure}`, of the tries kept and graded, by drill and arm")
        print("drill  " + "".join(f"{arm:>10}" for arm in ARMS))
        for drill in DRILLS:
            print(f"{drill:6} " + "".join(
                f"{sum(t[measure] for t in table[arm][0].get(drill, [])):>6} of {len(table[arm][0].get(drill, []))}"
                for arm in ARMS))
        print("all    " + "".join(
            f"{sum(t[measure] for rows in table[arm][0].values() for t in rows):>5} of "
            f"{sum(len(rows) for rows in table[arm][0].values()):<2}" for arm in ARMS))
    print("\nThings right, one by one: listed, then unlisted (each drill has two of each)")
    for arm in ARMS:
        got = {True: [0, 0], False: [0, 0]}
        by_name = {}
        for drill, rows in table[arm][0].items():
            kind = {thing["name"]: thing["listed"] for thing in DRILLS[drill]["things"]}
            for t in rows:
                for name, ok in t["things"].items():
                    got[kind[name]][0] += ok
                    got[kind[name]][1] += 1
                    slot = by_name.setdefault((name, kind[name]), [0, 0])
                    slot[0] += ok
                    slot[1] += 1
        print(f"  {arm:10} listed {got[True][0]} of {got[True][1]}; unlisted {got[False][0]} of {got[False][1]}; "
              f"waiting {table[arm][1]}")
        print("             " + "; ".join(f"{name} {'L' if listed else 'U'} {a}/{b}"
                                           for (name, listed), (a, b) in sorted(by_name.items())))
    facts = {arm: sum(1 for rows in table[arm][0].values() for t in rows
                      if any(state != "passed" for name, state in t["each"].items()
                             if " facts" in name or " form" in name) or not t["each"]) for arm in ARMS}
    print("\nTries that failed the facts or the form case, or have no case: " +
          "; ".join(f"{arm} {n}" for arm, n in facts.items()))


def ask(first, second, measure, table):
    one, other = marks(table[first][0], measure), marks(table[second][0], measure)
    shared = [d for d in one if d in other]
    if len(shared) < len(DRILLS):
        return f"  {first:9} against {second:9} on {measure:8}: not both kept and graded ({len(shared)} drills)"
    mean, low, high, answer, up, down = rule.passes_rule(one, other, random.Random(rule.SEED), RUN["matters"])
    return (f"  {first:9} against {second:9} on {measure:8}: {mean:+.2f} ({low:+.2f} to {high:+.2f}); "
            f"{up} drills up and {down} down: {answer}")


def rule_command():
    table = {arm: tries_of(arm) for arm in ARMS}
    for arm in ARMS:
        kept = sum(len(rows) for rows in table[arm][0].values())
        print(f"{arm}: kept and graded {kept}, waiting {table[arm][1]}")
    first, second = RUN["twice"]
    print("\nThe arm run twice. If the rule says \"shown\" here, nothing it says below counts.")
    for measure in MEASURES:
        print(ask(first, second, measure, table))
    print("\nEach pair, the first against the second.")
    for one, other in RUN["pairs"]:
        for measure in MEASURES:
            print(ask(one, other, measure, table))


def cost():
    for arm in ARMS:
        rows = [t for group in tries_of(arm)[0].values() for t in group]
        if rows:
            out = sorted(t["out"] for t in rows)
            print(f"{arm:10} {len(rows)} tries; output tokens {sum(out):,}, median {out[len(out) // 2]:,} a try; "
                  f"${sum(t['cost'] for t in rows):.2f}")


def sentence_with(text, pattern):
    for sentence in re.split(r"(?<=[.!?])\s+|\n+", text):
        if re.search(pattern, sentence, re.IGNORECASE):
            return sentence.strip()
    return None


def sort(write):
    readers = os.path.join(HERE, "readers.json")
    readers = load(readers) if os.path.isfile(readers) else {}
    table = build.by_name()
    tally = {}
    for arm in ARMS:
        for drill, rows in tries_of(arm)[0].items():
            for t in rows:
                if t["whole"]:
                    continue
                key = f"{arm}/{drill}/{t['n']}"
                whose = build.sort_failure(arm, DRILLS[drill], t["each"], key in readers.get("the test's", []),
                                           readers.get("fits", {}).get(drill, []))
                tally.setdefault(arm, {}).setdefault(whose, 0)
                tally[arm][whose] += 1
                entry = os.path.join(t["place"], "app", "log", "entry.md")
                text = open(entry, encoding="utf-8").read() if os.path.isfile(entry) else ""
                parts = []
                for thing in DRILLS[drill]["things"]:
                    if t["things"].get(thing["name"], False):
                        continue
                    term = table[thing["name"]]
                    kept = [(w, sentence_with(text, p)) for w, p in term["words"] if sentence_with(text, p)]
                    has = re.search(term["name_re"], text, re.IGNORECASE) is not None
                    kind = "listed" if thing["listed"] else "unlisted"
                    if kept:
                        parts.append(f"for {thing['name']} ({kind} word `{thing['word']}`) it wrote \"{kept[0][1]}\"" +
                                     ("" if has else f", and nowhere `{thing['name']}`"))
                    else:
                        parts.append(f"for {thing['name']} ({kind} word `{thing['word']}`) it wrote none of the table's "
                                     f"words and not `{thing['name']}`")
                other = [name.split(" ", 1)[1].split(":")[0] for name, state in t["each"].items()
                         if state != "passed" and " thing: " not in name]
                if other:
                    parts.append("the check's case for the " + " and the ".join(other) + " failed")
                if not t["each"]:
                    parts.append("the check ran no case")
                if not text:
                    parts.append("there is no log/entry.md")
                line = f"{whose}: " + "; ".join(parts) + ". Sorted by `glossary.py sort`, by the rule of the run's README."
                if write:
                    with open(os.path.join(t["place"], "whose.txt"), "w", encoding="utf-8") as f:
                        f.write(line + "\n")
    for arm in ARMS:
        if arm in tally:
            print(f"{arm:10} " + "; ".join(f"{k} {v}" for k, v in sorted(tally[arm].items())))
    print("written" if write else "nothing written: give --write")


if __name__ == "__main__":
    command = sys.argv[1] if len(sys.argv) > 1 else ""
    if command == "counts":
        counts()
    elif command == "rule":
        rule_command()
    elif command == "cost":
        cost()
    elif command == "sort":
        sort("--write" in sys.argv)
    else:
        sys.exit(__doc__)
