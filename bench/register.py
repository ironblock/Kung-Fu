#!/usr/bin/env python3
"""Each disc's register: which items a model needs, and the runs that show it. And its check.

    register.py check [FILE ...] [--target NAME]

With no file, it checks `discs/<target>/register.toml` for every disc, and that every disc with runs has
one. Files named on the line, such as drafts, need `--target` to say which disc they are for.

A register is a list of `[[need]]` entries. An entry is one comparison a run made: one model, in one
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
  - the register holds `[[need]]` entries and nothing else, and no entry twice;
  - each key is there and of its kind, and none is unknown; the area, version and runs are single words;
  - the area and version are there; each run is there, and each arm is in one of them: under the run's
    `tries/`, or a directory of the run that holds tasks;
  - the quote is at least 20 characters, and in the note of one of the runs (`README.md` or `STUDY.md`),
    with runs of spaces counted as one;
  - each text is of the entry's area, and in its texts.toml.
It exits with 1 when anything is wrong. It cannot tell that a quote answers this pair and not another of
the same run, that `outcome` and `way` follow from the quote, that the arms are the right way round, that a
later line of the note took the quote back, or that a text is the one the arm handed; a reader does that. Written 2026-12-03 by Claude Opus 5.5,
for issue #6, and mended that day after a review.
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
    for key in set(whole) - {"need"}:
        wrong.append(f"{name}: `{key}` is not a key a register has; an entry is a `[[need]]`")
    needs = whole.get("need", [])
    if not isinstance(needs, list) or not all(isinstance(n, dict) for n in needs):
        return wrong + [f"{name}: `need` should be a list of `[[need]]` tables"], 0
    if not needs:
        wrong.append(f"{name}: it holds no `[[need]]`")
    texts, seen = {}, {}
    for n, need in enumerate(needs, 1):
        at = f"{name}, need {n}"
        for key in set(need) - set(KEYS):
            wrong.append(f"{at}: `{key}` is not a key a need has")
        for key in sorted(NEEDED - set(need)):
            wrong.append(f"{at}: it has no `{key}`")
        bad = False
        for key, kind in KEYS.items():
            if key not in need:
                continue
            if not isinstance(need[key], kind) or (kind is list and not all(isinstance(v, str) for v in need[key])):
                wrong.append(f"{at}: `{key}` should be a {'list of words' if kind is list else kind.__name__}")
                bad = True
        if bad or NEEDED - set(need):
            continue
        for key in ("area", "version"):
            if not WORD.fullmatch(need[key]):
                wrong.append(f"{at}: `{key}` should be one word, as the folder is named")
        for run in need["runs"]:
            if not WORD.fullmatch(run):
                wrong.append(f"{at}: `{run}` should be a run's name, with no `/`")
        if any(not WORD.fullmatch(need[k]) for k in ("area", "version")) or any(not WORD.fullmatch(r) for r in need["runs"]):
            continue
        area_dir = os.path.join(ROOT, "discs", target, need["area"], need["version"])
        if not os.path.isdir(area_dir):
            wrong.append(f"{at}: discs/{target}/{need['area']}/{need['version']} is not there")
        if need["outcome"] not in OUTCOMES:
            wrong.append(f"{at}: outcome `{need['outcome']}` is not one of {', '.join(OUTCOMES)}")
        if need["outcome"] == "shown" and need.get("way") not in ("for", "against"):
            wrong.append(f"{at}: a shown outcome needs `way`, for or against")
        if need["outcome"] == "cannot tell" and "way" in need:
            wrong.append(f"{at}: a cannot-tell outcome has no `way`")
        if "way" in need and need["way"] not in ("for", "against"):
            wrong.append(f"{at}: `way` is for or against")
        if len(need["arms"]) != 2 or need["arms"][0] == need["arms"][1]:
            wrong.append(f"{at}: `arms` should be two names, not the same")
        if len(flat(need["says"]).strip()) < SHORTEST:
            wrong.append(f"{at}: the quote is too short to be found in one note and no other")
        if not need["runs"]:
            wrong.append(f"{at}: it names no run")
        key = (need["area"], tuple(need["runs"]), tuple(need["arms"]), need["measure"], need["says"])
        if key in seen:
            wrong.append(f"{at}: it is need {seen[key]} again")
        seen.setdefault(key, n)
        quoted = False
        held = set()
        for run in need["runs"]:
            run_dir = os.path.join(ROOT, "runs", target, need["area"], run)
            if not os.path.isdir(run_dir):
                wrong.append(f"{at}: runs/{target}/{need['area']}/{run} is not there")
                continue
            held |= {arm for arm in need["arms"] if is_arm(run_dir, arm)}
            for note in NOTES:
                note_path = os.path.join(run_dir, note)
                if os.path.isfile(note_path) and flat(need["says"]) in flat(open(note_path, encoding="utf-8").read()):
                    quoted = True
        for arm in need["arms"]:
            if arm not in held:
                wrong.append(f"{at}: no run it names holds the arm {arm}")
        if need["runs"] and not quoted:
            wrong.append(f"{at}: no note of {', '.join(need['runs'])} holds the words it quotes")
        for text in need.get("texts", []):
            area, _, text_name = text.partition("/")
            if area != need["area"]:
                wrong.append(f"{at}: the text {text} is not of this entry's area, {need['area']}")
                continue
            if area not in texts:
                found = os.path.join(area_dir, "items", "texts.toml")
                texts[area] = {t["name"] for t in tomllib.load(open(found, "rb")).get("text", [])} if os.path.isfile(found) else set()
            if text_name not in texts[area]:
                wrong.append(f"{at}: {text} is no text in discs/{target}/{area}/{need['version']}/items/texts.toml")
    return wrong, len(needs)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    one = sub.add_parser("check")
    one.add_argument("files", nargs="*")
    one.add_argument("--target")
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
    for line in wrong:
        print(f"WRONG {line}")
    print(f"{count} needs in {len(pairs)} registers, each as it must be" if not wrong else f"{len(wrong)} WRONG")
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
