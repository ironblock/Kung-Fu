#!/usr/bin/env python3
"""Check the `needs.toml` of each kata set of a hand-written area, as "Which techniques a kata needs" in
`design/discs.md` says.

    needs.py check [DISCS]    check every kata set of a hand-written area under DISCS, `discs` by default
    needs.py selfcheck        try the check on made-up sets, one fault at a time

A kata set of a hand-written area is a folder `drills/<set>` beside the area's `items/`. Its `needs.toml` has a
`[[kata]]` block for each kata of `tasks.md`, with `name`, such as `T01`, and `needs`, a list of technique ids.
`needs` lists every technique that the kata's reference answer uses. For each set this checks:

- each kata of `tasks.md` has one block and one reference answer, and each block and each answer names a kata of
  `tasks.md`.
- no block names a technique twice.
- each id is a technique of a hand-written area of the same disc, and no technique mends it.
- the actions that a program can read. The flags, the rule keys and the metavariables of each reference answer
  are read from it, as `bench/written.py` reads them from a row, with `--flag=value` read as `--flag value`. A technique whose `about` names only those
  actions is used when the answer has all of them, under the subcommand that its `about` names. A metavariable
  is used under any subcommand. A technique whose `about` names only its subcommand is used when the answer
  runs that subcommand. `needs` must list each such technique that is used, and none that is not.
- each action of an answer that no technique names, and that the subcommand's smallest form does not hold.
- the set's `README.md` shows the same list: for each kata, a table line that begins `| T01 |` and holds the
  ids of `needs`, each in backticks, and no other id.

A combining technique, and a technique whose `about` names no action that a program can read (such as
`pattern-tree` or `outline-typescript`), cannot be judged so. `needs` lists them by judgement, and the check
counts them. The README says why each is there.

The check then prints each technique that no kata needs.

Written 2026-12-15 by Claude Opus 5.5, for ironblock/Kung-Fu#50.
"""
import os
import re
import sys
import tempfile
import tomllib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import written  # noqa: E402


def techniques_of(disc_dir):
    """Every technique of the disc's hand-written areas: id -> (area, command, actions, by judgement)."""
    found, mended = {}, set()
    for area, where in written.areas_in_order(disc_dir):
        for item in tomllib.load(open(os.path.join(where, "items.toml"), "rb")).get("item", []):
            command, actions = written.about_actions(item["about"])
            judged = "builds_on" in item or not actions
            found[item["id"]] = (area, command, actions, judged)
            mended.update(m for m in item.get("mends", []) if isinstance(m, str))
    return found, mended


def used(techniques, answer):
    """The techniques that a reference answer uses, of those that a program can judge; and the actions of the
    answer that no technique names."""
    command, actions = written.row_actions(answer)
    hits, named = set(), set(written.PARTS.get(command, set()))
    for tid, (_, about_command, about, judged) in techniques.items():
        if judged:
            continue
        if about == {("cmd", about_command)}:
            if about_command == command:
                hits.add(tid)
            continue
        if all(kind == "meta" for kind, _ in about) or about_command == command:
            named |= about
            if about <= actions:
                hits.add(tid)
    return hits, sorted(a for a in actions if a not in named)


def check_set(disc, set_dir, techniques, mended, say):
    wrong = 0
    name = os.path.relpath(set_dir, os.path.join(disc, ".."))

    def fault(text):
        nonlocal wrong
        wrong += 1
        say(f"{name}: {text}")

    path = os.path.join(set_dir, "needs.toml")
    if not os.path.isfile(path):
        fault("has no needs.toml")
        return wrong, {}, 0
    tasks = re.findall(r"^(T\d\d)\. ", open(os.path.join(set_dir, "tasks.md"), encoding="utf-8").read(), re.M)
    answers = {}
    for line in open(os.path.join(set_dir, "reference", "answers.txt"), encoding="utf-8").read().splitlines():
        kata, colon, command = line.partition(":")
        if colon:
            answers[kata.strip()] = command.strip()
    blocks = tomllib.load(open(path, "rb")).get("kata", [])
    needs = {}
    for block in blocks:
        kata = block.get("name")
        if kata in needs:
            fault(f"two blocks name {kata}")
        needs[kata] = list(block.get("needs", []))
    for kata in tasks:
        if kata not in needs:
            fault(f"{kata} has no block in needs.toml")
    for kata in needs:
        if kata not in tasks:
            fault(f"needs.toml names {kata}, which tasks.md does not hold")
    for kata in answers:
        if kata not in tasks:
            fault(f"reference/answers.txt has an answer for {kata}, which tasks.md does not hold")
    judged = 0
    readme = open(os.path.join(set_dir, "README.md"), encoding="utf-8").read() \
        if os.path.isfile(os.path.join(set_dir, "README.md")) else ""
    for kata, ids in needs.items():
        if len(set(ids)) != len(ids):
            fault(f"{kata} names a technique twice")
        for tid in ids:
            if tid not in techniques:
                fault(f"{kata} needs {tid}, which is no technique of the disc")
            elif tid in mended:
                fault(f"{kata} needs {tid}, which another technique mends: name that one")
        if kata not in answers:
            if kata in tasks:
                fault(f"{kata} has no reference answer")
            continue
        hits, unnamed = used(techniques, answers[kata])
        for tid in sorted(hits - set(ids)):
            fault(f"{kata}'s reference answer uses {tid}, and its needs does not list it")
        for tid in ids:
            if tid in techniques and not techniques[tid][3] and tid not in hits:
                fault(f"{kata} needs {tid}, and its reference answer does not use it")
        judged += sum(1 for tid in ids if tid in techniques and techniques[tid][3])
        for kind, action in unnamed:
            fault(f"{kata}'s reference answer uses {kind} {action}, which no technique names")
        lines = [line for line in readme.splitlines() if re.match(rf"\|\s*{kata}\s*\|", line)]
        shown = [set(re.findall(r"`([^`]+)`", line)) & set(techniques) for line in lines]
        if set(ids) not in shown:
            fault(f"the README has no table line `| {kata} |` that shows the ids of its needs, and no other id")
    return wrong, needs, judged


def check(discs=os.path.join(ROOT, "discs"), say=print):
    wrong, sets, katas, judged = 0, 0, 0, 0
    for disc in sorted(os.listdir(discs)):
        disc_dir = os.path.join(discs, disc)
        if not os.path.isdir(disc_dir):
            continue
        techniques, mended = techniques_of(disc_dir)
        if not techniques:
            continue
        needed = set()
        for _, where in written.areas_in_order(disc_dir):
            drills = os.path.join(os.path.dirname(where), "drills")
            for name in sorted(os.listdir(drills)) if os.path.isdir(drills) else []:
                set_dir = os.path.join(drills, name)
                if not os.path.isfile(os.path.join(set_dir, "tasks.md")):
                    continue
                w, needs, j = check_set(disc_dir, set_dir, techniques, mended, say)
                wrong, sets, katas, judged = wrong + w, sets + 1, katas + len(needs), judged + j
                needed.update(tid for ids in needs.values() for tid in ids)
        alone = [tid for tid in techniques if tid not in needed and tid not in mended]
        if alone:
            say(f"{disc}: no kata needs {', '.join(alone)}")
    if not wrong:
        say(f"{sets} kata sets, {katas} katas: each needs.toml as the format asks; {judged} needs by judgement")
    return wrong


GOOD_ITEMS = '''written = "by hand"

[[item]]
id = "scan"
about = "ast-grep scan"
text = "Scan."
probe_rows = "scan"
by = "a writer"
on = 2026-12-15

[[item]]
id = "kind"
about = "ast-grep scan, rule key kind"
text = "Kind."
probe_rows = "kind"
by = "a writer"
on = 2026-12-15

[[item]]
id = "has"
about = "ast-grep scan, rule key has"
text = "Has."
probe_rows = "has"
by = "a writer"
on = 2026-12-15

[[item]]
id = "meta"
about = "ast-grep run, metavariable $A"
text = "Meta."
probe_rows = "meta"
by = "a writer"
on = 2026-12-15

[[item]]
id = "both"
about = "ast-grep scan, rule key kind and rule key has"
text = "Both."
no_row = "made up"
builds_on = ["kind", "has"]
by = "a writer"
on = 2026-12-15
'''
TASKS = "# Made up\n\nT01. One.\n\nT02. Two.\n"
ANSWERS = ("T01: ast-grep scan --inline-rules '{id: t, language: js, rule: {kind: call_expression, has: {pattern: $A}}}' src\n"
           "T02: ast-grep scan --inline-rules '{id: t, language: js, rule: {kind: number}}' src\n")
NEEDS = '''[[kata]]
name = "T01"
needs = ["scan", "kind", "has", "meta", "both"]

[[kata]]
name = "T02"
needs = ["scan", "kind"]
'''
README = "| Kata | Needs |\n| --- | --- |\n| T01 | `scan`, `kind`, `has`, `meta`, `both` |\n| T02 | `scan`, `kind` |\n"
MEND = '''
[[item]]
id = "kind-2"
about = "ast-grep scan, rule key kind"
text = "Kind, mended."
probe_rows = "kind"
by = "a writer"
on = 2026-12-15
mends = ["kind"]
'''
FAULTS = [
    ("no fault", None, None, None),
    ("a kata has no block", "needs", ('[[kata]]\nname = "T02"\nneeds = ["scan", "kind"]\n', ""), "T02 has no block"),
    ("a block names no kata", "needs", ('name = "T02"', 'name = "T03"'), "which tasks.md does not hold"),
    ("an id is no technique", "needs", ('needs = ["scan", "kind"]', 'needs = ["scan", "kind", "nothing"]'),
     "which is no technique"),
    ("a used technique is not listed", "needs", ('"scan", "kind", "has", "meta", "both"', '"scan", "kind", "meta", "both"'),
     "uses has"),
    ("a metavariable under scan is not listed", "needs", ('"scan", "kind", "has", "meta", "both"', '"scan", "kind", "has", "both"'),
     "uses meta"),
    ("a listed technique is not used", "needs", ('needs = ["scan", "kind"]', 'needs = ["scan", "kind", "has"]'),
     "does not use it"),
    ("an action that no technique names", "answers", ("{kind: number}", "{kind: number, regex: x}"),
     "uses key regex"),
    ("a technique that is mended", "items", (None, MEND), "which another technique mends"),
    ("the README shows another list", "readme", ("| T02 | `scan`, `kind` |", "| T02 | `scan` |"), "no table line `| T02 |`"),
    ("a set with no needs.toml", "no needs", None, "has no needs.toml"),
    ("an id given twice", "needs", ('needs = ["scan", "kind"]', 'needs = ["scan", "kind", "kind"]'), "names a technique twice"),
    ("a kata with no reference answer", "answers", ("T02: ", "T09: "), "T02 has no reference answer"),
    ("an answer for a kata that tasks.md does not hold", "answers", ("T02: ", "T09: "), "an answer for T09"),
    ("a reference answer with no space after its colon", "answers", ("T02: ", "T02:"), None),
    ("a rule given with =", "answers", ("scan --inline-rules '{id: t, language: js, rule: {kind: number}}'",
                                        "scan --inline-rules='{id: t, language: js, rule: {kind: number}}'"), None),
    ("a key in quotes, under =", "answers", ("scan --inline-rules '{id: t, language: js, rule: {kind: number}}'",
                                             "scan --inline-rules='{\"id\": \"t\", \"language\": \"js\", \"rule\": {\"kind\": \"number\", \"regex\": \"x\"}}'"),
     "uses key regex"),
]


def selfcheck():
    failed = 0
    for label, part, change, expect in FAULTS:
        files = {"items": GOOD_ITEMS, "needs": NEEDS, "answers": ANSWERS, "readme": README}
        if part == "items":
            files["items"] += change[1]
        elif part in files:
            assert change[0] in files[part], label
            files[part] = files[part].replace(change[0], change[1], 1)
        with tempfile.TemporaryDirectory() as tmp:
            items = os.path.join(tmp, "discs", "made-up", "USE", "1.0", "items")
            kata_set = os.path.join(tmp, "discs", "made-up", "USE", "1.0", "drills", "s")
            os.makedirs(items)
            os.makedirs(os.path.join(kata_set, "reference"))
            open(os.path.join(items, "items.toml"), "w").write(files["items"])
            open(os.path.join(kata_set, "tasks.md"), "w").write(TASKS)
            open(os.path.join(kata_set, "reference", "answers.txt"), "w").write(files["answers"])
            open(os.path.join(kata_set, "README.md"), "w").write(files["readme"])
            if part != "no needs":
                open(os.path.join(kata_set, "needs.toml"), "w").write(files["needs"])
            said = []
            wrong = check(os.path.join(tmp, "discs"), said.append)
            ok = (wrong == 0) if expect is None else any(expect in line for line in said)
            if not ok:
                failed += 1
                print(f"FAILED: {label}: the check said {said}")
    print(f"selfcheck: {len(FAULTS) - failed} of {len(FAULTS)} made-up sets judged as they must be")
    return 1 if failed else 0


if __name__ == "__main__":
    if sys.argv[1:2] == ["selfcheck"]:
        sys.exit(selfcheck())
    if sys.argv[1:2] == ["check"]:
        sys.exit(1 if check(*(sys.argv[2:3] or [])) else 0)
    sys.exit(__doc__.split("\n\n")[1])
