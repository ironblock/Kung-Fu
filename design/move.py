#!/usr/bin/env python3
"""The move to discs, done from one map.

    move.py plan            check the map: every tracked file under a moving root is moved once,
                            and no file lands where another is
    move.py apply           `git mv` each line of the map, so that git follows each file
    move.py new PATH        print where an old path went (a file, or a directory, or anything under one)

`design/move.tsv` holds the map: an old path and its new one on each line. A line moves a file, or a
directory and everything under it. Old commits keep their old paths, so every receipt still holds at
its own commit. Written 2026-12-01 by Claude Opus 5.5, for issue #6.
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = os.path.join(ROOT, "design", "move.tsv")
# Every tracked file under these is moved by the map; nothing under them stays.
ROOTS = ("bench/runs/", "bench/sets/", "bench/guides/", "bench/studies/", "bench/checks/", "pilot/")


def lines():
    out = []
    for line in open(MAP, encoding="utf-8"):
        if line.startswith("#") or not line.strip():
            continue
        old, new = line.rstrip("\n").split("\t")
        out.append((old, new))
    return out


def new(path, pairs=None):
    """Where an old path went, or None if the map does not move it."""
    path = path.rstrip("/")
    for old, to in pairs or lines():
        if path == old:
            return to
        if path.startswith(old + "/"):
            return to + path[len(old):]
    return None


def tracked():
    return subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, check=True).stdout.decode().split("\0")[:-1]


def plan(pairs):
    files = tracked()
    wrong = []
    olds = [old for old, _ in pairs]
    for old in olds:
        if olds.count(old) > 1:
            wrong.append(f"{old} is in the map twice")
        if any(old != other and old.startswith(other + "/") for other in olds):
            wrong.append(f"{old} is under another line of the map")
    moved = {}
    for path in files:
        to = new(path, pairs)
        if to is None:
            if path.startswith(ROOTS):
                wrong.append(f"{path} is under a moving root, and the map does not move it")
            continue
        moved[path] = to
    staying = set(files) - set(moved)
    targets = {}
    for path, to in moved.items():
        if to in targets:
            wrong.append(f"{path} and {targets[to]} would both be {to}")
        targets[to] = path
        if to in staying:
            wrong.append(f"{path} would land on {to}, which is there and does not move")
    for old, _ in pairs:
        if not any(p == old or p.startswith(old + "/") for p in files):
            wrong.append(f"{old} holds no tracked file")
    for line in wrong:
        print(f"WRONG {line}")
    print(f"{len(moved)} files in {len(pairs)} lines; {len(staying)} stay" if not wrong else f"{len(wrong)} WRONG")
    return 1 if wrong else 0


def apply(pairs):
    if plan(pairs):
        sys.exit("move.py: the map is wrong; nothing was moved")
    files = tracked()
    expected = {new(path, pairs) or path for path in files}
    # A line whose new path is inside another's goes after it: `git mv` puts a directory inside one
    # that is already there, so a run moved after its STUDY.md had been put in place would land a
    # level too deep. (Found on 2026-12-01, in the first try of this move, and mended.)
    for old, to in sorted(pairs, key=lambda pair: pair[1].count("/")):
        os.makedirs(os.path.dirname(os.path.join(ROOT, to)), exist_ok=True)
        subprocess.run(["git", "mv", old, to], cwd=ROOT, check=True)
    now = set(tracked())
    if now != expected:
        for path in sorted(now - expected)[:10]:
            print(f"WRONG {path} is there, and the map does not put it there")
        for path in sorted(expected - now)[:10]:
            print(f"WRONG {path} is not there, and the map puts a file there")
        sys.exit("move.py: the files are not where the map puts them")
    print(f"{len(pairs)} lines moved; every file is where the map puts it")


def main():
    if len(sys.argv) < 2 or sys.argv[1] not in ("plan", "apply", "new"):
        sys.exit(__doc__)
    pairs = lines()
    if sys.argv[1] == "plan":
        sys.exit(plan(pairs))
    if sys.argv[1] == "apply":
        apply(pairs)
        return
    for path in sys.argv[2:]:
        print(new(path, pairs) or f"{path}: not moved")


if __name__ == "__main__":
    main()
