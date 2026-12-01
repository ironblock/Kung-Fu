#!/usr/bin/env python3
"""After the move: rewrite the paths that notes name, from the same map, and check every link.

    relink.py plan      say which notes would change, and how many paths in each
    relink.py apply     rewrite them; a note under runs/ or discs/ gets one dated line saying so
    relink.py check     every relative link in every note resolves, and no note names an old path

A note is a Markdown file written about the work: a README, a hand-off, a launch note, a study, a
change log, and the front pages. What a subject or an agent was given, or wrote, is a record and
is left as it is: tries, handed texts and held files, task lists, requests, briefs (`WRITER*.md`,
`ADVERSARY.md`, `MENDER.md`) and agents' reports. So is `design/discs.md`, whose table names the old
paths on purpose. A path is rewritten where a note names it:

  - as a link, `[words](path)`, relative to the note: read from the note's old place, mapped, and
    written from its new place;
  - from the repository's root, as `bench/runs/...` or `pilot/...`, in any form;
  - relative to the note, as `../...`, in backticks;
  - in a link to this repository on GitHub that names a branch, not a commit.

Only a path that was a file or a directory at the commit before the move is rewritten. Written
2026-12-01 by Claude Opus 5.5, for issue #6.
"""
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import move  # noqa: E402

ROOT = move.ROOT
BEFORE = "db4da51ff77ca9924b6bee6a5d32c59280596206"   # main, just before the move
TODAY = "2026-12-01"
NAMES = ("README.md", "HANDOFF.md", "LAUNCH.md", "STUDY.md", "AGENTS.md", "SMALL-MODEL.md")
RECORDS = ("/tries/", "/texts/", "/passes/", "/holds/", "/app/", "/src/", "/writers/", "/notes/an-", "/marked/")
FRONT = ("README.md", "AGENTS.md", "bench/README.md", "bench/SMALL-MODEL.md")
LINE = (f"*(Paths in this note were rewritten on {TODAY} by Claude Opus 5.5, for the move to discs: "
        f"`design/move.tsv` maps each old path to its new one. At commit {BEFORE[:9]} they read as first written.)*")

# A path from the root: `bench/runs/` or `pilot/` and what follows, never the bare word "pilot".
ROOTED = re.compile(r"(?<![\w./-])((?:bench/(?:runs|sets|guides|studies|checks)|pilot)/[\w.@+/-]*)")
LINK = re.compile(r"(\]\()([^)\s]+)(\))")
TICKED = re.compile(r"(`)(\.\.?/[^`\s]+)(`)")
GITHUB = re.compile(r"(https://github\.com/ironblock/Kung-Fu/(?:blob|tree)/)([^/\s)]+)/([^\s)#]+)")


def old_paths():
    names = subprocess.run(["git", "ls-tree", "-r", "--name-only", "-z", BEFORE], cwd=ROOT,
                           capture_output=True, check=True).stdout.decode().split("\0")[:-1]
    paths = set(names)
    for name in names:
        parts = name.split("/")
        for i in range(1, len(parts)):
            paths.add("/".join(parts[:i]))
    return paths


def notes():
    files = subprocess.run(["git", "ls-files", "-z", "*.md"], cwd=ROOT, capture_output=True,
                           check=True).stdout.decode().split("\0")[:-1]
    out = []
    for f in files:
        name = os.path.basename(f)
        if any(r in "/" + f for r in RECORDS) or f.startswith("design/"):
            continue
        if name in NAMES or name.startswith("CHANGES") or "/changes/" in f:
            out.append(f)
    return out


def split_tail(path):
    """A path and what follows it that is not part of it: a stop, a comma, an anchor."""
    m = re.match(r"^(.*?)([.,:;)]*)$", path)
    return m.group(1), m.group(2)


def rewrite(text, old_place, new_place, olds, pairs):
    """The text with each old path it names rewritten, and how many were."""
    count = 0
    old_dir, new_dir = os.path.dirname(old_place), os.path.dirname(new_place)

    def relative(target):
        nonlocal count
        anchor = ""
        if "#" in target:
            target, anchor = target.split("#", 1)
            anchor = "#" + anchor
        if not target or target.startswith(("http:", "https:", "mailto:", "/")):
            return None
        was = os.path.normpath(os.path.join(old_dir, target))
        if was not in olds:
            return None
        now = move.new(was, pairs) or was
        made = os.path.relpath(now, new_dir or ".")
        if target.endswith("/") and not made.endswith("/"):
            made += "/"
        if made == target:
            return None
        count += 1
        return made + anchor

    def link(m):
        made = relative(m.group(2))
        return m.group(0) if made is None else m.group(1) + made + m.group(3)

    def ticked(m):
        made = relative(m.group(2))
        return m.group(0) if made is None else m.group(1) + made + m.group(3)

    def rooted(m):
        nonlocal count
        path, tail = split_tail(m.group(1))
        if path.rstrip("/") not in olds:
            return m.group(0)
        made = move.new(path.rstrip("/"), pairs)
        if made is None:
            return m.group(0)
        count += 1
        return made + ("/" if path.endswith("/") else "") + tail

    def github(m):
        nonlocal count
        ref, path = m.group(2), m.group(3)
        if re.fullmatch(r"[0-9a-f]{7,40}", ref):
            return m.group(0)
        clean, tail = split_tail(path)
        made = move.new(clean.rstrip("/"), pairs) if clean.rstrip("/") in olds else None
        if made is None:
            return m.group(0)
        count += 1
        return m.group(1) + ref + "/" + made + tail

    text = GITHUB.sub(github, text)
    text = LINK.sub(link, text)
    text = TICKED.sub(ticked, text)
    text = ROOTED.sub(rooted, text)
    return text, count


def changes():
    pairs = move.lines()
    old_of = {}
    for old, to in pairs:
        old_of[to] = old
    olds = old_paths()
    out = []
    for note in notes():
        old_place = note
        for old, to in pairs:
            if note == to or note.startswith(to + "/"):
                old_place = old + note[len(to):]
        text = open(os.path.join(ROOT, note), encoding="utf-8").read()
        made, count = rewrite(text, old_place, note, olds, pairs)
        if count:
            out.append((note, text, made, count))
    return out


def check():
    olds_named, broken = 0, 0
    for note in notes():
        text = open(os.path.join(ROOT, note), encoding="utf-8").read()
        for m in LINK.finditer(text):
            target = m.group(2).split("#", 1)[0]
            if not target or target.startswith(("http:", "https:", "mailto:")):
                continue
            if not os.path.exists(os.path.normpath(os.path.join(ROOT, os.path.dirname(note), target))):
                print(f"WRONG {note}: the link {m.group(2)} leads nowhere")
                broken += 1
        for m in ROOTED.finditer(text):
            path = split_tail(m.group(1))[0].rstrip("/")
            if not os.path.exists(os.path.join(ROOT, path)) and move.new(path) is not None:
                print(f"WRONG {note}: names {path}, which moved")
                olds_named += 1
    print("every link in every note leads somewhere, and no note names a path that moved"
          if not (broken or olds_named) else f"{broken + olds_named} WRONG")
    return 1 if broken or olds_named else 0


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in ("plan", "apply", "check"):
        sys.exit(__doc__)
    if sys.argv[1] == "check":
        sys.exit(check())
    found = changes()
    for note, _, _, count in found:
        print(f"{count:4d}  {note}")
    print(f"{len(found)} notes, {sum(c for *_, c in found)} paths")
    if sys.argv[1] == "apply":
        for note, _, made, _ in found:
            if note not in FRONT and note.startswith(("runs/", "discs/")):
                made = made.rstrip("\n") + "\n\n" + LINE + "\n"
            open(os.path.join(ROOT, note), "w", encoding="utf-8").write(made)


if __name__ == "__main__":
    main()
