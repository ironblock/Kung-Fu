#!/usr/bin/env python3
"""Each disc's register: comparisons from its runs, each with the run's own words for what its rule answered. And its check.

    register.py check [FILE ...] [--target NAME]

With no file, it checks `discs/<target>/register.toml` for every disc, and that every disc with runs has
one. Files named on the line, such as drafts, need `--target` to say which disc they are for.

A register is a list of `[[comparison]]` tables. Each is one comparison a run made: one model, in one
setting, given something, against something else, on one area of the target at one version, and what
the run's own rule answered. Its keys:

  area, version   where its drills are: `discs/<target>/<area>/<version>` must be there
  model           the subject, as the run's note names it
  setting         how it was asked: the harness, the form of the message, the effort
  gives           what the arm compared gives its subject, in words
  texts           (where the arm gave a text built from items) the text's `<area>/<name>` in texts.toml
  against         what it was compared with, in words
  arms            the two arms as the run names them: the one that gives, then the one it is set against
  measure         what the rule compared: "pass rate", or what was spent
  outcome         what the run's own rule answered: "shown", "no difference" or "cannot tell"
  way             when shown: "for" if the difference favours what the arm gives, "against" if not. Also on
                  "no difference" when the rule's own answer names a direction smaller than the size that
                  matters, as "the first spends more, by less than half"
  says            the run's own words for that answer, quoted exactly from its note
  runs            the runs, by name, under `runs/<target>/<area>/`: the run that asked the rule, and any
                  run that holds one of the arms, when the two arms were sent in two runs

The check stops at nothing and reports everything:
  - the register holds `[[comparison]]` tables and nothing else, and no comparison twice;
  - each key is there and of its kind, and none is unknown; the area, version and runs are single words;
  - the area and version are there; each run is there, and each arm is in one of them: under the run's
    `tries/`, or a directory of the run that holds tasks;
  - the quote is at least 20 characters, and in the note of one of the runs (`README.md` or `STUDY.md`),
    with runs of spaces counted as one;
  - each text is of the comparison's area, and in its texts.toml.
With no file named it also checks the front page, `README.md`, where its Status names the runs behind a
finding in a table. A front page is written by hand, after the runs, and nothing else holds it to them:
  - each row links a run that is there, and gives a number;
  - each number in a row, written with its sign and two decimals, is in a note of that run;
  - the row's first number, with its interval where the row gives one as "+0.26 (+0.08 to +0.44)", is what
    the `says` of a comparison of that run begins its numbers with, and that comparison is shown, for.
    Where the row names two arms before the number, they are that comparison's arms. A row that holds
    more, after a `;`, is held the same way for each part that names two arms;
  - where the paragraph above the table counts the runs, as "Five runs", the table has that many rows.
This is a search for the same characters, and no more. It cannot tell that a number is the answer the
row says it is, or that the row's words are true: "fixed before it ran" is not checked by anything here.
(Added 2026-12-06 by Claude Fable 5.2, at the maintainer's ask.)

It exits with 1 when anything is wrong. It cannot tell that a quote answers this pair and not another of
the same run, that `outcome` and `way` follow from the quote, that the arms are the right way round, that a
later line of the note took the quote back, or that a text is the one the arm handed; a reader does that. Written 2026-12-03 by Claude Opus 5.5,
for issue #6, and mended that day after a review. The same day `[[need]]` was renamed `[[comparison]]`, since a comparison and
its answer do not say what a model needs.
"""
import argparse
import glob
import os
import re
import sys
import tomllib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS = {"area": str, "version": str, "model": str, "setting": str, "gives": str, "texts": list,
        "against": str, "arms": list, "measure": str, "outcome": str, "way": str, "says": str, "runs": list}
NEEDED = set(KEYS) - {"texts", "way"}
OUTCOMES = ("shown", "no difference", "cannot tell")
NOTES = ("README.md", "STUDY.md")
FRONT = "README.md"
NUMBER = re.compile(r"[+-]\d+\.\d\d")
LEAD = re.compile(r"([+-]\d+\.\d\d)(?: \(([+-]\d+\.\d\d) to ([+-]\d+\.\d\d)\))?")
COUNT = {w: n for n, w in enumerate("one two three four five six seven eight nine ten eleven twelve".split(), 1)}


def flat(text):
    return re.sub(r"\s+", " ", text)


WORD = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]*")
TASK = re.compile(r"[A-Z]+[0-9]+")
SHORTEST = 20     # a quote shorter than this could be found in nearly any note


def is_arm(run_dir, arm):
    """An arm of a box run is under its `tries/`; an arm of an earlier run is a directory that holds tasks."""
    if os.path.isdir(os.path.join(run_dir, "tries", arm)):
        return True
    there = os.path.join(run_dir, arm)
    return os.path.isdir(there) and any(TASK.fullmatch(d) and os.path.isdir(os.path.join(there, d)) for d in os.listdir(there))


def check_file(path, target):
    wrong = []
    name = os.path.relpath(path, ROOT) if path.startswith(ROOT) else path
    try:
        whole = tomllib.load(open(path, "rb"))
    except (OSError, tomllib.TOMLDecodeError) as err:
        return [f"{name}: cannot be read: {err}"], 0
    for key in set(whole) - {"comparison"}:
        wrong.append(f"{name}: `{key}` is not a key a register has; a register is a list of `[[comparison]]` tables")
    entries = whole.get("comparison", [])
    if not isinstance(entries, list) or not all(isinstance(e, dict) for e in entries):
        return wrong + [f"{name}: `comparison` should be a list of `[[comparison]]` tables"], 0
    if not entries:
        wrong.append(f"{name}: it holds no `[[comparison]]`")
    texts, seen = {}, {}
    for n, entry in enumerate(entries, 1):
        at = f"{name}, comparison {n}"
        for key in set(entry) - set(KEYS):
            wrong.append(f"{at}: `{key}` is not a key a comparison has")
        for key in sorted(NEEDED - set(entry)):
            wrong.append(f"{at}: it has no `{key}`")
        bad = False
        for key, kind in KEYS.items():
            if key not in entry:
                continue
            if not isinstance(entry[key], kind) or (kind is list and not all(isinstance(v, str) for v in entry[key])):
                wrong.append(f"{at}: `{key}` should be a {'list of words' if kind is list else kind.__name__}")
                bad = True
        if bad or NEEDED - set(entry):
            continue
        for key in ("area", "version"):
            if not WORD.fullmatch(entry[key]):
                wrong.append(f"{at}: `{key}` should be one word, as the folder is named")
        for run in entry["runs"]:
            if not WORD.fullmatch(run):
                wrong.append(f"{at}: `{run}` should be a run's name, with no `/`")
        if any(not WORD.fullmatch(entry[k]) for k in ("area", "version")) or any(not WORD.fullmatch(r) for r in entry["runs"]):
            continue
        area_dir = os.path.join(ROOT, "discs", target, entry["area"], entry["version"])
        if not os.path.isdir(area_dir):
            wrong.append(f"{at}: discs/{target}/{entry['area']}/{entry['version']} is not there")
        if entry["outcome"] not in OUTCOMES:
            wrong.append(f"{at}: outcome `{entry['outcome']}` is not one of {', '.join(OUTCOMES)}")
        if entry["outcome"] == "shown" and entry.get("way") not in ("for", "against"):
            wrong.append(f"{at}: a shown outcome needs `way`, for or against")
        if entry["outcome"] == "cannot tell" and "way" in entry:
            wrong.append(f"{at}: a cannot-tell outcome has no `way`")
        if "way" in entry and entry["way"] not in ("for", "against"):
            wrong.append(f"{at}: `way` is for or against")
        if len(entry["arms"]) != 2 or entry["arms"][0] == entry["arms"][1]:
            wrong.append(f"{at}: `arms` should be two names, not the same")
        if len(flat(entry["says"]).strip()) < SHORTEST:
            wrong.append(f"{at}: the quote is too short to be found in one note and no other")
        if not entry["runs"]:
            wrong.append(f"{at}: it names no run")
        key = (entry["area"], tuple(entry["runs"]), tuple(entry["arms"]), entry["measure"], entry["says"])
        if key in seen:
            wrong.append(f"{at}: it is comparison {seen[key]} again")
        seen.setdefault(key, n)
        quoted = False
        held = set()
        for run in entry["runs"]:
            run_dir = os.path.join(ROOT, "runs", target, entry["area"], run)
            if not os.path.isdir(run_dir):
                wrong.append(f"{at}: runs/{target}/{entry['area']}/{run} is not there")
                continue
            held |= {arm for arm in entry["arms"] if is_arm(run_dir, arm)}
            for note in NOTES:
                note_path = os.path.join(run_dir, note)
                if os.path.isfile(note_path) and flat(entry["says"]) in flat(open(note_path, encoding="utf-8").read()):
                    quoted = True
        for arm in entry["arms"]:
            if arm not in held:
                wrong.append(f"{at}: no run it names holds the arm {arm}")
        if entry["runs"] and not quoted:
            wrong.append(f"{at}: no note of {', '.join(entry['runs'])} holds the words it quotes")
        for text in entry.get("texts", []):
            area, _, text_name = text.partition("/")
            if area != entry["area"]:
                wrong.append(f"{at}: the text {text} is not of this comparison's area, {entry['area']}")
                continue
            if area not in texts:
                found = os.path.join(area_dir, "items", "texts.toml")
                texts[area] = {t["name"] for t in tomllib.load(open(found, "rb")).get("text", [])} if os.path.isfile(found) else set()
            if text_name not in texts[area]:
                wrong.append(f"{at}: {text} is no text in discs/{target}/{area}/{entry['version']}/items/texts.toml")
    return wrong, len(entries)


def check_front(path):
    """The table under the front page's Status, against the registers and the notes of the runs it names."""
    name = os.path.relpath(path, ROOT) if path.startswith(ROOT) else path
    try:
        text = open(path, encoding="utf-8").read()
    except OSError as err:
        return [f"{name}: cannot be read: {err}"], 0
    found = re.search(r"^## Status\n(.*?)^((?:\|[^\n]*\n)+)", text, re.S | re.M)
    if not found or "\n## " in found.group(1):
        return [f"{name}: no table under `## Status`; if the finding's runs are named another way now, change check_front"], 0
    above, rows = found.group(1).strip().split("\n\n")[-1], found.group(2).strip().split("\n")[2:]
    wrong = []
    for word in re.findall(r"\b(\w+) runs\b", above):
        said = COUNT.get(word.lower(), int(word) if word.isdigit() else None)
        if said is not None and said != len(rows):
            wrong.append(f"{name}: it says \"{word} runs\" above a table of {len(rows)}")
    registers = {}
    for n, row in enumerate(rows, 1):
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        at = f"{name}, row {n} of the table under Status"
        link = re.search(r"\]\((runs/([^/)]+)/([^/)]+)/([^/)]+))/?\)", cells[0])
        if not link:
            wrong.append(f"{at}: its first cell links no run, as `runs/<target>/<area>/<run>`")
            continue
        run_path, target, area, run = link.groups()
        if not os.path.isdir(os.path.join(ROOT, run_path)):
            wrong.append(f"{at}: {run_path} is not there")
            continue
        numbers = NUMBER.findall(cells[-1])
        if not numbers:
            wrong.append(f"{at}: its last cell gives no number, as +0.26")
            continue
        notes = " ".join(open(os.path.join(ROOT, run_path, note), encoding="utf-8").read()
                         for note in NOTES if os.path.isfile(os.path.join(ROOT, run_path, note)))
        for number in sorted(set(numbers), key=numbers.index):
            if number not in notes:
                wrong.append(f"{at}: {number} is in no note of {run}")
        if target not in registers:
            try:
                registers[target] = tomllib.load(open(os.path.join(ROOT, "discs", target, "register.toml"), "rb")).get("comparison", [])
            except (OSError, tomllib.TOMLDecodeError):
                registers[target] = []
        shown = [e for e in registers[target] if isinstance(e, dict) and e.get("area") == area and run in e.get("runs", [])
                 and e.get("outcome") == "shown" and e.get("way") == "for"]
        if not shown:
            wrong.append(f"{at}: discs/{target}/register.toml holds no comparison of {run} that is shown, for")
        for k, claim in enumerate(cells[-1].split(";")):
            # A claim is a part of the cell between `;`. The first is held to the register, and so is any
            # that names two arms. A later one that names none, as "+0.39 by the mended checks", is held
            # to the note alone.
            lead = LEAD.search(claim)
            arms = re.findall(r"`([^`]+)`", claim[:lead.start()]) if lead else []
            if not shown or not lead or (k and len(arms) != 2):
                continue
            lead = [g for g in lead.groups() if g]
            if not any(NUMBER.findall(str(e.get("says", "")))[:len(lead)] == lead
                       and (len(arms) != 2 or e.get("arms") == arms) for e in shown):
                wrong.append(f"{at}: no comparison of {run} that is shown, for"
                             f"{', of ' + arms[0] + ' against ' + arms[1] + ',' if len(arms) == 2 else ','} has a `says` whose "
                             f"first number{'s are' if len(lead) > 1 else ' is'} {', '.join(lead)}")
    return wrong, len(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    one = sub.add_parser("check")
    one.add_argument("files", nargs="*")
    one.add_argument("--target")
    one.add_argument("--front", help="a front page to check in place of README.md, such as a draft")
    args = parser.parse_args()
    if args.files:
        if not args.target:
            sys.exit("register.py: say which disc the files are for, with --target")
        pairs = [(os.path.abspath(f), args.target) for f in args.files]
    else:
        pairs = [(f, os.path.basename(os.path.dirname(f)))
                 for f in sorted(glob.glob(os.path.join(ROOT, "discs", "*", "register.toml")))]
    wrong, count = [], 0
    if not args.files:
        for disc in sorted(os.listdir(os.path.join(ROOT, "runs"))):
            if os.path.isdir(os.path.join(ROOT, "runs", disc)) and not disc.startswith("_") \
                    and not os.path.isfile(os.path.join(ROOT, "discs", disc, "register.toml")):
                wrong.append(f"discs/{disc}: it has runs, and no register.toml")
    for path, target in pairs:
        found, n = check_file(path, target)
        wrong += found
        count += n
    rows = None
    if not args.files or args.front:
        found, rows = check_front(os.path.abspath(args.front) if args.front else os.path.join(ROOT, FRONT))
        wrong += found
    for line in wrong:
        print(f"WRONG {line}")
    front = "" if rows is None else f"; the front page's {rows} rows, each held to its run's notes and comparisons"
    print(f"{count} comparison{'' if count == 1 else 's'} in {len(pairs)} register{'' if len(pairs) == 1 else 's'}, each as it must be{front}" if not wrong else f"{len(wrong)} WRONG")
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
