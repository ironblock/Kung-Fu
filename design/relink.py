#!/usr/bin/env python3
"""After the move: rewrite the links in notes, from the same map, and check that each leads somewhere.

    relink.py plan      say which notes would change, and how many paths in each
    relink.py apply     rewrite them; a note under runs/ or discs/ gets one dated line saying so
    relink.py check     every link in every note leads somewhere; no front page names a path gone since
                        the move: from the root, relative in backticks, or in a GitHub link to a branch

Two kinds of note are rewritten, in two ways.

  - A front page says how things are now: `README.md`, `AGENTS.md`, `FINDINGS.md`, the notes under
    `bench/`, `runs/README.md` and each disc's own `README.md`. Every path it names is rewritten: a
    link, a path from the root such as `bench/runs/...` or `pilot/...`, a path in backticks relative
    to the page such as `../...`, and a link to this repository on GitHub that names a branch.
  - A note under `runs/` or `discs/` is evidence: a run's note, a launch note, a study, a set's
    README or change log. (A set's README is source as well; it keeps its words, and opens with a
    dated line, written by hand, that says where the set is now and the command that checks it.) Only the targets of its links are rewritten, never its words, so what it
    says reads as it was written, and a quote or a command recorded as run is left as it was.
    It gets one dated line saying so. `python3 design/move.py new PATH` says where a path it names went.

What a subject or an agent was given or wrote is a record, and is not touched: tries, handed texts and
held files, task lists, requests, briefs (a run's `HANDOFF.md`, the runner checks' notes, `WRITER*.md`,
`ADVERSARY.md`, `MENDER.md`) and agents' reports. Nor is `design/discs.md`, whose table names the old
paths on purpose. A note's old place is read from the longest line of the map that holds it: a study
moved into a run is the study, not the run. Only a path that was a file or a directory at the commit
before the move is rewritten.

Written 2026-12-01 by Claude Opus 5.5, for issue #6; rewritten that day, after a review found that the
first version took the shorter line for a nested note, and rewrote words in evidence and records.
"""
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import move  # noqa: E402

ROOT = move.ROOT
BEFORE = "db4da51ff77ca9924b6bee6a5d32c59280596206"   # main, just before the move
TODAY = "2026-12-01"
NAMES = ("README.md", "LAUNCH.md", "STUDY.md")
RECORDS = ("/tries/", "/texts/", "/passes/", "/holds/", "/app/", "/src/", "/writers/", "/notes/an-", "/marked/")
BRIEFS = ("runs/_bench/2026-11-13-runner-check/README.md", "runs/_bench/2026-11-13-runner-check-b/README.md")
FRONT = ("README.md", "AGENTS.md", "FINDINGS.md", "bench/README.md", "bench/SMALL-MODEL.md", "runs/README.md")

ROOTED = re.compile(r"(?<![\w./-])((?:bench/(?:runs|sets|guides|studies|checks)|pilot)/[\w.@+/-]*)")
LINK = re.compile(r"(\]\()([^)\s]+)(\))")
TICKED = re.compile(r"(`)(\.\.?/[^`\s]+)(`)")
GITHUB = re.compile(r"(https://github\.com/ironblock/Kung-Fu/(?:blob|tree)/)([^/\s)]+)/([^\s)#]+)")
# For the check: a path from the root, bare or not; and any word in backticks, read relative to the page.
NAMED = re.compile(r"(?<![\w./-])(bench/(?:runs|sets|guides|studies|checks)(?:/[\w.@+/-]*)?|pilot/[\w.@+/-]*)")
BACKTICKED = re.compile(r"`([\w.][\w./@+-]*)`")


def front(note):
    return note in FRONT or re.fullmatch(r"discs/[^/]+/README\.md", note) is not None


def dated_line(links, run_json_changed):
    did = []
    if links:
        did.append("where this note's links lead")
    if run_json_changed:
        did.append("the `set` in its run's `run.json`")
    return (f"*(On {TODAY}, for the move to discs, Claude Opus 5.5 rewrote {' and '.join(did)}; this note's words are "
            f"as they were. A path it names may have moved: `python3 design/move.py new PATH` says where. At commit "
            f"{BEFORE[:9]} every path reads as first written.)*")


def old_paths():
    listed = subprocess.run(["git", "ls-tree", "-r", "--name-only", "-z", BEFORE], cwd=ROOT, capture_output=True)
    if listed.returncode:
        sys.exit(f"relink.py: this clone does not hold {BEFORE[:9]}, the commit before the move; "
                 f"fetch it with `git fetch --depth=1 origin {BEFORE}`")
    names = listed.stdout.decode().split("\0")[:-1]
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
        if front(f):
            out.append(f)
            continue
        if any(r in "/" + f for r in RECORDS) or f.startswith("design/") or f in BRIEFS:
            continue
        if f.startswith(("runs/", "discs/")) and (name in NAMES or name.startswith("CHANGES") or "/changes/" in f):
            out.append(f)
    return out


def old_place(note, pairs):
    """Where a note was before the move: by the longest line of the map that holds it."""
    best = None
    for old, to in pairs:
        if note == to or note.startswith(to + "/"):
            if best is None or len(to) > len(best[1]):
                best = (old, to)
    return note if best is None else best[0] + note[len(best[1]):]


def split_tail(path):
    """A path and what follows it that is not part of it: a stop, a comma, a bracket."""
    m = re.match(r"^(.*?)([.,:;)]*)$", path)
    return m.group(1), m.group(2)


def rewrite(text, was_at, now_at, olds, pairs, every):
    """The text with the old paths it names rewritten, and how many were. Only links, unless `every`."""
    count = 0
    old_dir, new_dir = os.path.dirname(was_at), os.path.dirname(now_at)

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

    def rooted(m):
        nonlocal count
        path, tail = split_tail(m.group(1))
        made = move.new(path.rstrip("/"), pairs) if path.rstrip("/") in olds else None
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
    if every:
        text = TICKED.sub(link, text)
        text = ROOTED.sub(rooted, text)
    return text, count


def run_json_changed(note):
    """Whether the `set` of the run.json beside this run's note was rewritten by the move."""
    path = os.path.join(ROOT, os.path.dirname(note), "run.json")
    if not note.endswith("/README.md") or not os.path.isfile(path):
        return False
    was = old_place(os.path.relpath(path, ROOT), move.lines())
    before = subprocess.run(["git", "show", f"{BEFORE}:{was}"], cwd=ROOT, capture_output=True)
    if before.returncode:
        return False
    return json.loads(before.stdout).get("set") != json.load(open(path)).get("set")


def changes():
    pairs = move.lines()
    olds = old_paths()
    out = []
    for note in notes():
        text = open(os.path.join(ROOT, note), encoding="utf-8").read()
        made, count = rewrite(text, old_place(note, pairs), note, olds, pairs, every=front(note))
        # A note that already has its dated line is not given another: `apply` can be run again.
        changed_json = not front(note) and run_json_changed(note) and "for the move to discs, Claude Opus 5.5 rewrote" not in text
        if count or changed_json:
            out.append((note, made, count, changed_json))
    return out


OLDS = None


def check():
    global OLDS
    OLDS = old_paths()
    wrong = 0
    for note in notes():
        text = open(os.path.join(ROOT, note), encoding="utf-8").read()
        here = os.path.dirname(note)
        targets = [m.group(2) for m in LINK.finditer(text)]
        if front(note):
            targets += [m.group(2) for m in TICKED.finditer(text)]
        for target in targets:
            path = target.split("#", 1)[0]
            # A pattern, as `../runs/<target>/<area>/`, names no one path.
            if not path or path.startswith(("http:", "https:", "mailto:")) or "<" in path or "*" in path:
                continue
            if not os.path.exists(os.path.normpath(os.path.join(ROOT, here, path))):
                print(f"WRONG {note}: {target} leads nowhere")
                wrong += 1
        if front(note):
            # A front page names no path that was there before the move and is gone now: from the root,
            # as `bench/runs` with or without what follows; relative to the page, in backticks, with or
            # without `./`; or in a link to this repository on GitHub that names a branch. A line that
            # quotes what the page said before ("this said ...") is let be.
            for line in text.split("\n"):
                if "this said" in line:
                    continue
                named = [m.group(1) for m in NAMED.finditer(line)]
                named += [os.path.normpath(os.path.join(here, m.group(1))) for m in BACKTICKED.finditer(line)]
                named += [split_tail(m.group(3))[0] for m in GITHUB.finditer(line) if not re.fullmatch(r"[0-9a-f]{7,40}", m.group(2))]
                for path in named:
                    path = split_tail(path)[0].rstrip("/")
                    if path in OLDS and not os.path.exists(os.path.join(ROOT, path)):
                        print(f"WRONG {note}: names {path}, which is gone since the move")
                        wrong += 1
    print("every link in every note leads somewhere, and no front page names a path that moved"
          if not wrong else f"{wrong} WRONG")
    return 1 if wrong else 0


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in ("plan", "apply", "check"):
        sys.exit(__doc__)
    if sys.argv[1] == "check":
        sys.exit(check())
    found = changes()
    for note, _, count, changed_json in found:
        print(f"{count:4d}{' +run.json' if changed_json else ''}  {note}")
    print(f"{len(found)} notes, {sum(c for _, _, c, _ in found)} paths")
    if sys.argv[1] == "apply":
        for note, made, count, changed_json in found:
            if not front(note):
                made = made.rstrip("\n") + "\n\n" + dated_line(count, changed_json) + "\n"
            open(os.path.join(ROOT, note), "w", encoding="utf-8").write(made)


if __name__ == "__main__":
    main()
