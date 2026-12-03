#!/usr/bin/env python3
"""Each disc's register: which items a model needs, and the runs that show it. And its check.

    register.py check [FILE ...] [--target NAME]

With no file, it checks `discs/<target>/register.toml` for every disc that has one. A file elsewhere,
such as a draft, needs `--target` to say which disc it is for.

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
  way             when shown: "for" if the difference favours what the arm gives, "against" if not
  says            the run's own words for that answer, quoted exactly from its note
  runs            the runs, by name, under `runs/<target>/<area>/`: the run that asked the rule, and any
                  run that holds one of the arms, when the two arms were sent in two runs

The check stops at nothing and reports everything: each key is there and of its kind, and none is
unknown; the area and version are there; each run is there, and each arm is in one of them; the quote is in the
note of one of the runs (`README.md` or `STUDY.md`), with runs of spaces counted as one; each text is
in its area's texts.toml. It exits with 1 when anything is wrong. Written 2026-12-03 by Claude Opus 5.5,
for issue #6.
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


def check_file(path, target):
    wrong = []
    try:
        needs = tomllib.load(open(path, "rb")).get("need", [])
    except (OSError, tomllib.TOMLDecodeError) as err:
        return [f"{path}: cannot be read: {err}"], 0
    texts = {}
    for n, need in enumerate(needs, 1):
        at = f"{os.path.relpath(path, ROOT) if path.startswith(ROOT) else path}, need {n}"
        for key in set(need) - set(KEYS):
            wrong.append(f"{at}: `{key}` is not a key a need has")
        for key in sorted(NEEDED - set(need)):
            wrong.append(f"{at}: it has no `{key}`")
        for key, kind in KEYS.items():
            if key in need and not isinstance(need[key], kind):
                wrong.append(f"{at}: `{key}` should be a {kind.__name__}")
        if any(not isinstance(need.get(k), KEYS[k]) for k in NEEDED if k in need):
            continue
        if NEEDED - set(need):
            continue
        area_dir = os.path.join(ROOT, "discs", target, need["area"], need["version"])
        if not os.path.isdir(area_dir):
            wrong.append(f"{at}: discs/{target}/{need['area']}/{need['version']} is not there")
        if need["outcome"] not in OUTCOMES:
            wrong.append(f"{at}: outcome `{need['outcome']}` is not one of {', '.join(OUTCOMES)}")
        if need["outcome"] == "shown" and need.get("way") not in ("for", "against"):
            wrong.append(f"{at}: a shown outcome needs `way`, for or against")
        if need["outcome"] != "shown" and "way" in need:
            wrong.append(f"{at}: only a shown outcome has a `way`")
        if len(need["arms"]) != 2 or not all(isinstance(a, str) for a in need["arms"]):
            wrong.append(f"{at}: `arms` should be two names")
        if not need["runs"]:
            wrong.append(f"{at}: it names no run")
        quoted = False
        held = set()
        for run in need["runs"]:
            run_dir = os.path.join(ROOT, "runs", target, need["area"], run)
            if not os.path.isdir(run_dir):
                wrong.append(f"{at}: runs/{target}/{need['area']}/{run} is not there")
                continue
            for arm in need["arms"]:
                if os.path.isdir(os.path.join(run_dir, arm)) or os.path.isdir(os.path.join(run_dir, "tries", arm)):
                    held.add(arm)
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
            area, _, name = text.partition("/")
            if area not in texts:
                found = glob.glob(os.path.join(ROOT, "discs", target, area, "*", "items", "texts.toml"))
                texts[area] = {t["name"] for f in found for t in tomllib.load(open(f, "rb")).get("text", [])}
            if name not in texts[area]:
                wrong.append(f"{at}: {text} is no text in discs/{target}/{area}/*/items/texts.toml")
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
