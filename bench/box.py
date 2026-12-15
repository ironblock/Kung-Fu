#!/usr/bin/env python3
"""One tool for bouts where a student is given a text in a box: a headless `claude -p` student that
can read and write files and do nothing else.

    box.py declarations --pristine P --out DIR [--no-comments] [--dirs D ...] [--name NAME] [--public]
    box.py setup BOUT
    box.py launch BOUT [--stance S ...] [--kata K ...] [--parallel 8] [--timeout 900]
    box.py fake BOUT --stance S --with reference|plain [--over]
    box.py forget BOUT --stance S [--kata K ...] [--n N ...]
    box.py grade BOUT [--again] [--parallel 4]
    box.py tally BOUT [--strict]
    box.py compare BOUT [--with-spoiled]
    box.py simulate BOUT
    box.py answers BOUT --kata K [--stance S]
    box.py check-katas SET [--window stub|none]
    box.py scan FILE ...
    box.py check-setups
    box.py selfcheck

`declarations` cuts the type declarations of the .ts files directly in each of `--dirs`, the library's source
directories under `src` (default `camera`), and joins them in that order into NAME.d.ts, or NAME-bare.d.ts with
--no-comments (default NAME `declarations`). With one directory each file is headed `// <file>`, as the
text-only run's were; with more than one, `// <dir>/<file>`.

Such a text declares every name its files export, and many of those the package does not export: a reader who
imports one gets "is not a function". --public cuts the same text down to the package's public surface, into
NAME-public.d.ts or NAME-public-bare.d.ts. A function, constant, class or enum stays only if src/index.ts exports
it as a value (directly, through `export *`, or under another name, which the text then shows; a default export
named by `export { default as X }` is shown as X, and no longer as the file's default). A type or interface stays
if src/index.ts exports it, or if a declaration that stays refers to it, by its name or through an
`import("./x.js").T` type as tsc writes for inferred types, followed until nothing changes; the kept types the
package does not itself export are listed. If a kept declaration still refers to a type of the text that is gone,
nothing is written. Everything else goes whole, with its
overloads and comments, and so does a line `export { a } from "./b.js"`, which declares nothing, or
`export { a };` where each name is imported by a relative path. Imports no kept
declaration uses go too, and a file with nothing left is left out. The TypeScript compiler of the runner's
node_modules does the reading, through node: its type checker gives what src/index.ts exports, and its parser
gives each declaration whole. Each file of the result must parse with no syntax error, or nothing is written.
Without --public the text is byte for byte as before (2026-11-19).

`setup` refuses to hand a declarations text that offers a value src/index.ts does not export, unless run.json
names exactly those values under the text's "not exported", with a "counted" sentence that the bout's README.md or
STUDY.md holds. A file offers a value by each function, class, enum or namespace it marks `export`, by each name of
its `export const|let|var` statements, and by each name in its `export { ... }` lists that is not marked `type`,
under the name after `as`. A declarations text is one handed under a name ending .d.ts, or whose `path` or `file`
ends .d.ts, or whose `made` begins `box.py declarations`. `setup` checks only the texts that the attempts it is about
to set up are handed. It reads src/index.ts in the pristine, and it records what it found in each of those attempts'
setup.json, under "exports checked": counts and sha256 sums, not the names. `check-setups` needs no library. Each
attempt set up from EXPORTS_CHECKED_FROM on must hold that record for each declarations text it was handed, and
run.json's "not exported" names must give the sha256. `selfcheck` tries both on made-up texts and packages.
(Added 2026-12-07 by Claude Opus 5.5.) `check-setups` also fails when a bout kept attempts at a kata that its run.json does not
count, as a bout that names no katas does not count a kata with a newer version. (Added 2026-12-15 by Claude Opus 5.5.)

BOUT is a bout's directory. It holds `run.json`, the request form and its own texts. Each attempt is kept in
`BOUT/tries/<arm>/<task>/<n>/`. The machine's paths come from options or from `bench/box.local.json`,
which git ignores: {"pristine": P, "runner": R, "boxes": "/home/dev", "raw": "/home/raw", "texts": T}.

run.json:

    {
      "set": "../../../../discs/babylon-lite/camera/1.39/drills/camera",   the task set: a directory, from BOUT or absolute
      "tasks": ["K1", "P1"],                 optional; all of the set's tasks when left out, but those with a
                                             newer version (AM1 when the set has AM1b)
      "request": "request.md",               the request form in BOUT, with @BOX@, @GUIDE@ and @ASK@
      "window": "stub",                      "stub" or "none": a stand-in `window` in the grader
      "texts": {
        "bare": {"path": "/abs/outside/bare.d.ts", "sha256": "...", "bytes": 14002,
                 "made": "box.py declarations --no-comments, tsc 6.0.3",
                 "not exported": {"names": [...], "counted": "..."}},   optional; see `setup` above
        "note": {"file": "note.md", "sha256": "..."}   a file in BOUT; every text needs its sha256
      },                                     a `path` not from the root is taken from box.local.json's "texts"
      "arms": {
        "none": {"model": "haiku", "effort": "medium", "files": {}, "guide": "", "tries": 3},
        "bare": {"model": "haiku", "effort": "medium", "files": {"camera-api.d.ts": "bare"},
                 "guide": "What I do have is ... in @BOX@/app/camera-api.d.ts.", "tries": 3},
        "rota": {"model": "haiku", "effort": "medium", "files": {"ledger.toml": ["l1", "l2", "l3"]},
                 "guide": "...", "tries": 3}  try n takes entry (n-1) mod 3
      },
      "twice": ["none", "none-b"],           optional: one arm run twice, compared first
      "pairs": [["bare", "none"]],           the pairs the rule is asked about, in this order
      "matters": 0.25                        the difference in share passed that matters
    }

The guide paragraph replaces @GUIDE@. An empty one takes @GUIDE@ out with the blank line after it.

Two things were added on 2026-11-20 for tasks that change a file that is there already (runs/_across/2026-11-20-patch/set).
A task may hold `start.txt`: it names a file, from the set's root, and each box of that task starts with that
file at the path `file.txt` names. A stance may give "holds": "<name>". bench/small.py then puts the text of the
task's `holds/<name>.md` in its message in place of the task's files, and `setup` writes that text's sha256 into
setup.json. `bench/holds.py` makes those texts. A bout may give "reply": "edits": small.py then asks for the
change as edits and applies them; its docstring says how. A stance may give "tasks": a list of the bout's tasks;
`setup` then makes that stance's attempts for those tasks only, and `tally` shows a dash for the others.
A stance whose "model" is "small" needs no "effort": bench/small.py sends it one message and takes one reply,
and `launch` here leaves it alone. An attempt small.py did not send because it was over a context limit holds
did-not-fit.json, and `tally` counts it. `tally` also counts a stance's kept attempts that small.py marked as cut off
by their length limit, and those whose output tokens are an estimate, when there are any. An attempt cut off is not
an answer. `tally` leaves it out of its table of passes and says how many it left out; `compare` counts it as a
failure of its task. Its tokens and cost still count in its stance's line. A stance with more attempts cut off is not thereby
better: its count stands beside its passes, and `small.py launch --again-cut-off` sends those attempts again.
An attempt cut off is a failure of its own kind: its whose.txt begins "too long:". `tally` lists it with the failures,
and `tally --strict` stops if an attempt cut off is sorted any other way, or an attempt not cut off is sorted "too long".
bench/README.md, under "Bouts with headless students (`box.py`)", says how a bout goes and what each kept file is.
"""
import argparse
import concurrent.futures
import contextlib
import glob
import hashlib
import io
import json
import math
import os
import random
import re
import secrets
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time

import oldflags
import rule

BENCH = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(BENCH)
LOCAL = os.path.join(BENCH, "box.local.json")
PRINT = threading.RLock()

SYSTEM = ("You are given one task in one message. The message is the whole task. "
          "Do what it asks, in the form it asks for.")
MODEL_WORDS = {"haiku": "a Haiku model", "sonnet": "a Sonnet model", "opus": "an Opus model"}
# The sha256 of the two declaration texts as the text-only run's README records them.
KNOWN = {False: "8187adf9d7f9ceaaea78a84ee9b03479f0e254649336fc3540104d29c647e784",
         True: "6eb658f9f54043ed0726418845981ef05caa42032069734dc269584c84aa30a6"}
# The declarations texts a bout hands from 2026-12-14 (issue #33): `declarations --public` at Babylon Lite 1.39.0,
# tsc 6.0.3, for each area's directories, with comments (False) and without (True). Each offers no value that the
# package's root does not export. discs/babylon-lite/README.md gives the commands. `declarations --public` says
# whether what it made is the text named here.
PUBLIC = {
    ("camera",): {False: (46042, "c9e360f49ece3abd3c6c6a78e2d7fc567f764fb83e710549cf650b55d3ec56bf"),
                  True: (12445, "1e56dc50a677a69f4f48af7de8aa87419ba317940b199514490c5a7eb37f5d28")},
    ("animation",): {False: (34360, "c3d890c7a2f1549b0ccae01b857a634d3d2b186665299dbf2c588d6d4af124dd"),
                     True: (15141, "ae5112806786add35f8eb3c856e5e5de0844115363054f0276185eec58c8d91c")},
    ("mesh", "light", "shadow", "scene"): {
        False: (161268, "286c491b3d299941fafca06592eeff793eebd20c5287cc10e6c5b4b32d1f928c"),
        True: (52525, "e962055428363ea85a8ae228d32f0e6455c0b360236cfb2545283fe998996206")},
}
# An arm whose model is "small" is sent one message and gives one reply, by bench/small.py. box.py sets it up
# and grades, tallies and compares it, but never launches it.
ONE_SHOT = "small"
DID_NOT_FIT = "did-not-fit.json"  # small.py writes it beside setup.json for a message over its context limit
TOO_LONG = "too long"  # the sort of a try cut off by its length limit; see tally
KEPT_FILES = ("report.txt", "record.json", "steps.json", "grade.json", "grade.txt", "whose.txt")


def say(*words):
    with PRINT:
        print(*words, flush=True)


def bytes_of(path):
    with open(path, "rb") as f:
        return f.read()


def text_of(path):
    with open(path, encoding="utf-8", errors="replace") as f:
        return f.read()


def json_of(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_text(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def write_json(path, value):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(value, f, indent=1)


def sha256(path):
    return hashlib.sha256(bytes_of(path)).hexdigest()


def local():
    try:
        return json_of(LOCAL)
    except (OSError, ValueError):
        return {}


def option(args, name, default=None):
    value = getattr(args, name, None) or local().get(name) or default
    if value is None:
        sys.exit(f"box.py: give --{name}, or put \"{name}\" in {LOCAL}")
    return os.path.abspath(value)


def runner_modules(args):
    runner = option(args, "runner")
    return os.path.join(runner, "node_modules") if os.path.isdir(os.path.join(runner, "node_modules")) else runner


# ------------------------------------------------------------------------------------------- the config

class Run:
    def __init__(self, path):
        self.dir = os.path.abspath(path)
        self.name = os.path.basename(self.dir.rstrip("/"))
        self.cfg = json_of(os.path.join(self.dir, "run.json"))
        self.set = os.path.normpath(os.path.join(self.dir, self.cfg["set"])) if "set" in self.cfg else None
        self.tries = os.path.join(self.dir, "tries")
        self.arms = self.cfg.get("arms", {})
        assert "tries" not in self.arms, "an arm may not be called `tries`"
        self.texts = self.cfg.get("texts", {})
        self.window = self.cfg.get("window", "stub")
        assert self.window in ("stub", "none"), self.window
        self.matters = float(self.cfg.get("matters", 0.25))

    def tasks(self):
        have = set_tasks(self.set)
        wanted = self.cfg.get("tasks") or [t for t in have if t not in superseded(have)]
        missing = [t for t in wanted if t not in have]
        assert not missing, f"the set has no task {missing}"
        return list(wanted)

    def text_path(self, name):
        """Where a text is. A `path` that does not start at the root is taken from the directory that
        box.local.json names as "texts", so that a bout's config holds no machine's own path."""
        text = self.texts[name]
        if "path" not in text:
            return os.path.join(self.dir, text["file"])
        if os.path.isabs(text["path"]):
            return text["path"]
        texts = local().get("texts")
        if not texts:
            sys.exit(f"box.py: the text `{name}` is given as `{text['path']}`; put \"texts\", the directory "
                     f"that holds it, in {LOCAL}")
        return os.path.join(os.path.abspath(texts), text["path"])

    def files_of(self, arm, n):
        """file name in `app` -> text name, for attempt n of the stance."""
        out = {}
        for where, which in (self.arms[arm].get("files") or {}).items():
            out[where] = which[(n - 1) % len(which)] if isinstance(which, list) else which
        return out

    def try_dir(self, arm, task, n):
        return os.path.join(self.tries, arm, task, str(n))

    def raw_dir(self, args, arm, task, n):
        return os.path.join(option(args, "raw", "/home/raw"), self.name, arm, task, str(n))

    def all_tries(self):
        return sorted(os.path.dirname(p) for p in glob.glob(os.path.join(self.tries, "*", "*", "*", "setup.json")))


def set_tasks(path):
    return sorted(os.path.basename(d) for d in glob.glob(os.path.join(path, "tasks", "*")) if os.path.isdir(d))


def superseded(tasks):
    """The katas that have a newer version in `tasks`: the same id with a later letter after it, such as AM1 when
    AM1b is there, and AM1 and AM1b when AM1c is. A bout that names no katas does not take them; one that names a kata takes it. Added
    2026-12-14 by Claude Opus 5.5, with the new animation katas of CHANGES-4.md."""
    newest = {}
    for t in set(tasks):
        base = t[:-1] if t[-1] in "bcdefghijklmnopqrstuvwxyz" else t
        newest[base] = max(newest.get(base, base), t, key=lambda v: (len(v), v))
    return {t for t in set(tasks) if t != newest[t[:-1] if t[-1] in "bcdefghijklmnopqrstuvwxyz" else t]}


def task_file(set_dir, task, name):
    return os.path.join(set_dir, "tasks", task, name)


def answer_file(set_dir, task):
    path = task_file(set_dir, task, "answer-file.txt")
    return text_of(path).strip() if os.path.exists(path) else None


def check_texts(run):
    """Every text in run.json, and every text a stance names, is there and has its sha256 and size.
    Returns the faults."""
    bad = []
    used = {t for arm in run.arms for n in range(1, int(run.arms[arm].get("tries", 1)) + 1)
            for t in run.files_of(arm, n).values()}
    for name in sorted(used | set(run.texts)):
        if name not in run.texts:
            bad.append(f"{name}: no such text in run.json")
            continue
        text, path = run.texts[name], run.text_path(name)
        if not os.path.isfile(path):
            bad.append(f"{name}: {path} is not there")
            continue
        if "path" in text:
            if os.path.abspath(path).startswith(REPO + os.sep):
                bad.append(f"{name}: a text given by `path` must be outside the repository")
            if not text.get("made"):
                bad.append(f"{name}: no line saying how it was made")
        if not text.get("sha256"):
            bad.append(f"{name}: run.json gives no sha256")
        elif sha256(path) != text["sha256"]:
            bad.append(f"{name}: sha256 {sha256(path)[:12]} is not the {str(text.get('sha256'))[:12]} run.json gives")
        if text.get("bytes") is not None and os.path.getsize(path) != text["bytes"]:
            bad.append(f"{name}: {os.path.getsize(path)} bytes, run.json says {text['bytes']}")
    return bad


# --------------------------------------------------------------------------------------------- exports
# What a declarations text offers, against what the package exports. See the docstring. Added 2026-12-07 by
# Claude Opus 5.5.

# A try set up at or after this time must hold "exports checked" for each declarations text it is handed. It is
# the time the check was readied to land on main, set just before the merge, as the maintainer asked. A try set up
# before it was set up by a box.py without the check.
EXPORTS_CHECKED_FROM = "2026-12-10T07:10:24Z"
IDENT = r"[A-Za-z_$][\w$]*"
QUOTE_OR_SLASH = re.compile(r"[\"'`/]")
BLOCK_START = re.compile(r"(?:export\s+)?(?:declare\s+)?(?:abstract\s+)?"
                         r"(?:class|interface|enum|const\s+enum|namespace|module|global)\b")
EXPORTED_VALUE = re.compile(rf"export\s+(?:declare\s+)?(?:abstract\s+)?"
                            rf"(?:function\s*\*?|class|enum|const\s+enum|namespace|module)\s+({IDENT})")
EXPORTED_VARIABLES = re.compile(r"export\s+(?:declare\s+)?(?:const|let|var)\s+(.*);", re.S)
EXPORTED_TYPE = re.compile(rf"export\s+(?:declare\s+)?(?:type|interface)\s+{IDENT}|export\s+type\s*\{{")
EXPORT_LIST = re.compile(r'export\s*\{([^{}]*)\}\s*(?:from\s*(?:"[^"]*"|\'[^\']*\'))?\s*;', re.S)
NOT_ASCII = re.compile(r"[^\x00-\x7f\u2028\u2029]|\\")
OTHER_MODULE = re.compile(r"declare\s+(?:module\s*[\"']|global\b)")
CONFLICT_MARKER = re.compile(r"(?:^|(?<=[\r\u2028\u2029]))(?:<{7}|={7}|>{7}|\|{7})", re.M)
LOCAL_TYPE = re.compile(rf"(?:export\s+)?(?:declare\s+)?(?:interface|type)\s+({IDENT})")
LOCAL_VALUE = re.compile(rf"(?:export\s+)?(?:declare\s+)?(?:abstract\s+)?"
                         rf"(?:function\s*\*?|class|enum|const\s+enum|namespace|module)\s+({IDENT})")
LOCAL_VARIABLES = re.compile(r"(?:export\s+)?(?:declare\s+)?(?:const|let|var)\s+([\s\S]*?);?$")
TYPE_IMPORTS = re.compile(rf"import\s+type\s+(?:\{{([^{{}}]*)\}}|\*\s+as\s+({IDENT})|({IDENT}))")
LOCAL_STATEMENT = re.compile(r"(?:declare\s+|import\b|(?:abstract\s+)?"
                             r"(?:class|function|const|let|var|enum|namespace|interface|type)\s)")
# The "counted" sentence is held to the run's note by the test bench/register.py holds a quote to: each run of
# white space is taken as one space, and a sentence shorter than this could be found in nearly any note.
SHORTEST = 20
NOTES = ("README.md", "STUDY.md")


def string_end(source, i):
    """The index just past the string or template literal that begins at source[i]. None when it has no end, or
    when a `${...}` in a template literal holds a quote, a backtick or a `/`: this does not read code in a template
    literal."""
    quote, j = source[i], i + 1
    while j < len(source):
        if source[j] == "\\":
            j += 2
        elif source[j] == quote:
            return j + 1
        elif source[j] in "\n\r" and quote != "`":
            return None
        elif quote == "`" and source.startswith("${", j):
            depth, j = 1, j + 2
            while depth and j < len(source):
                if source[j] in "\"'`/":
                    return None
                depth += {"{": 1, "}": -1}.get(source[j], 0)
                j += 1
        else:
            j += 1
    return None


def blanked(source):
    """(text, unread): a TypeScript file with its comments taken out and the insides of its strings and template
    literals taken out. A comment leaves its line breaks, or one space. A string keeps its quotes. `unread` names
    the first thing this cannot read safely: a comment or a string with no end, a template literal whose `${...}`
    holds a quote, a backtick or a `/`, or a `/` outside any comment and string, as in a regex literal. The text
    stops there, and the caller refuses."""
    out, i = [], 0

    def fault(what):
        return "".join(out), [f"line {source.count(chr(10), 0, i) + 1}: {what}"]

    while m := QUOTE_OR_SLASH.search(source, i):
        out.append(source[i:m.start()])
        i = m.start()
        if source.startswith("//", i):
            # a line comment ends at a line break, and TypeScript takes a lone CR, U+2028 and U+2029 as line
            # breaks too
            ends = [e for e in (source.find(c, i) for c in "\n\r\u2028\u2029") if e >= 0]
            out.append(" ")
            i = min(ends) if ends else len(source)
        elif source.startswith("/*", i):
            end = source.find("*/", i + 2)
            if end < 0:
                return fault("a comment with no end")
            out.append("\n" * source.count("\n", i, end) or " ")
            i = end + 2
        elif source[i] == "/":
            return fault("a / outside any comment and string, as in a regex literal")
        elif (end := string_end(source, i)) is None:
            return fault("a string with no end, or a template literal whose ${...} holds a quote, a backtick or a /")
        else:
            out.append(source[i] * 2)
            i = end
    return "".join(out) + source[i:], []


def statements(text):
    """(statements, rest): the top-level statements of a text that `blanked` gave. A statement ends at a `;`
    outside any bracket, or at the `}` that closes a class, interface, enum, namespace, module or global block.
    `rest` is what is left at the end with no end, or from the statement that holds a bracket that closes none;
    the caller refuses it."""
    out, start, depth = [], 0, 0
    for i, ch in enumerate(text):
        if ch in "({[":
            depth += 1
        elif ch in ")}]":
            depth -= 1
            if depth < 0:  # a bracket that closes none: the rest is refused
                return [s for s in out if s and s != ";"], text[start:].strip()
            if depth == 0 and ch == "}" and BLOCK_START.match(text[start:i].strip()):
                out.append(text[start:i + 1].strip())
                start = i + 1
        elif ch == ";" and depth == 0:
            out.append(text[start:i + 1].strip())
            start = i + 1
    return [s for s in out if s and s != ";"], text[start:].strip()


def top_commas(s):
    """s split at each comma outside (), [], {} and <>; `=>` is no bracket. None when the brackets do not close."""
    parts, depth, part = [], 0, []
    for ch in s.replace("=>", "~~"):
        depth += ch in "([{<"
        depth -= ch in ")]}>"
        if depth < 0:
            return None
        if ch == "," and depth == 0:
            parts.append("".join(part))
            part = []
        else:
            part.append(ch)
    return None if depth else parts + ["".join(part)]


def outside_brackets(s):
    """s with whatever is inside (), [] and {} taken out; each bracket leaves a space."""
    out, depth = [], 0
    for ch in s:
        if ch in "({[":
            depth += 1
            out.append(" ")
        elif ch in ")}]":
            depth -= 1
            out.append(" ")
        elif depth == 0:
            out.append(ch)
    return "".join(out)


def offered_values(source, ambient=False):
    """(values, unread): the names a reader can import as values from a file, by the file's own `export`
    statements. A function, class, enum or namespace marked `export` offers its name. An `export const|let|var`
    statement offers each name it declares, all of them when it declares several. An `export { ... }` list, with or
    without `from`, offers each name in it that is not marked `type`, under its name after `as`. Types and
    interfaces are not values. A name in an `export { ... } from` list counts as a value unless it is marked
    `type`: the module it comes from is not read. A namespace counts as a value, even one that holds only types. A
    declaration without `export` is not offered.

    A name in an `export { ... }` list with no `from`, which the file imports with `type` or declares only as an
    interface or a type alias, is read in the way that refuses on each side. The package's index (not `ambient`)
    offers no value by it, and a declaration file (`ambient`) offers a value by it.

    In the index, this sees a declaration only where it begins a statement. So an interface or type alias that
    follows a function's body in the same statement is not seen, and its name counts as a value. A name declared
    both as a type and as a value counts as a value. So does each name that a `const`, `let` or `var` declares.
    But a `<` or `>` may be a comparison, so where one stands in a statement that declares more than one name, only
    the first name counts. A name that a destructuring pattern declares does not count, so it stays a type if it is
    also declared as one. The trusts above go the other way in the index: a name exported `from` another module
    unmarked, a name imported without `type` and exported, and a namespace that holds only types, each count as a
    value there. The library compiles with `isolatedModules`. Under it, TypeScript refuses each of these in an
    `export { ... }` list when the name is only a type, and the unseen type alias too. It does not refuse
    `export namespace` with only types in it, so that one is taken on trust.

    In a declaration file (`ambient`) with no `export { ... }` statement, TypeScript offers every top-level
    declaration, with `export` or not. So such a file is refused, and `export {};` makes it readable.

    `unread` holds each statement this cannot read whole. Such are `export default`, `export *`, `export =`, and a
    list that offers a name as `default`. So is a `declare module "..."` or `declare global` block anywhere in a
    statement, and a bracket that closes none. So is an `export const|let|var` with a `<` or `>` after an `=`. In
    the index, so is one that declares more than one name and holds a `<` or `>` anywhere. A declaration file holds
    no expression, so there a `<` or `>` before any `=` is a type's bracket. `unread` also holds what `blanked`
    cannot read. Outside strings and comments, a backslash is refused too, and so is a character outside ASCII but
    U+2028 and U+2029: this reads ASCII names only. So is a line that begins as a merge conflict's marker does. The
    caller refuses then, and nothing is guessed. A BOM at the start is no part of the text.

    This reads TypeScript as people and tools write it, and was held to TypeScript's own compiler on the texts the
    bench uses. It is not a TypeScript parser, and a text made to mislead it can still get past it."""
    text, unread = blanked(source[1:] if source.startswith("\ufeff") else source)
    if unread:
        return set(), unread
    if bad := NOT_ASCII.search(text):
        return set(), [f"line {text.count(chr(10), 0, bad.start()) + 1}: a character outside ASCII, or a backslash, "
                       f"outside any string and comment"]
    if bad := CONFLICT_MARKER.search(text):
        return set(), [f"line {text.count(chr(10), 0, bad.start()) + 1}: a line that begins as a merge conflict's "
                       f"marker does, which TypeScript reads past"]
    values, listed, type_only = set(), False, set()
    found, rest = statements(text)
    local_values = set()
    for st in found if not ambient else ():
        if m := LOCAL_VALUE.match(st):
            local_values.add(m.group(1))
        elif m := LOCAL_VARIABLES.match(st):
            declared = m.group(1).replace("=>", "~~")
            parts = top_commas(declared) or [declared]
            if len(parts) > 1 and re.search(r"[<>]", declared):
                parts = parts[:1]  # `<` and `>` may be comparisons, so only the first name is sure
            local_values |= {n.group(1) for p in parts if (n := re.match(rf"\s*({IDENT})", p))}
        elif m := LOCAL_TYPE.match(st):
            type_only.add(m.group(1))
        elif m := TYPE_IMPORTS.match(st):
            type_only |= {p.split(" as ")[-1] for p in (" ".join(x.split()) for x in (m.group(1) or "").split(","))
                          if p} | {m.group(2), m.group(3)} - {None}
        elif st.startswith("import") and (m := re.match(r"import\s*(?:\w+\s*,\s*)?\{([^{}]*)\}", st)):
            parts = (" ".join(x.split()) for x in m.group(1).split(","))
            type_only |= {p[len("type "):].split(" as ")[-1] for p in parts if p.startswith("type ")}
    type_only -= local_values
    for st in found:
        if any(m.start() for m in re.finditer(r"\bexport\b", outside_brackets(st))):
            unread.append(st[:100])  # two statements run together, as after a function's body
        elif OTHER_MODULE.search(outside_brackets(st)):
            unread.append(st[:100])  # it adds to another module, or to the global scope
        elif m := EXPORTED_VALUE.match(st):
            values.add(m.group(1))
        elif m := EXPORTED_VARIABLES.fullmatch(st):
            parts = top_commas(m.group(1)) or []
            names = [re.fullmatch(rf"\s*({IDENT})\s*(?:[:=][\s\S]*)?", p) for p in parts]
            declared = m.group(1).replace("=>", "~~")
            if ("=" in declared and re.search(r"[<>]", declared[declared.index("="):])
                    or not ambient and len(parts) > 1 and re.search(r"[<>]", declared)):
                unread.append(st[:100])  # `<` and `>` may be comparisons, so the commas are unsure
            elif names and all(names):
                values |= {n.group(1) for n in names}
            else:
                unread.append(st[:100])
        elif EXPORTED_TYPE.match(st):
            pass
        elif m := EXPORT_LIST.fullmatch(st):
            listed = True
            for part in m.group(1).split(","):
                part = " ".join(part.split())
                if not part or re.fullmatch(rf"type {IDENT}(?: as {IDENT})?", part):
                    continue
                # `x as default` is a default export, as `export default` is, and it is refused the same way
                if not re.fullmatch(rf"{IDENT}(?: as {IDENT})?", part) or part.split(" as ")[-1] == "default":
                    unread.append(st[:100])
                    break
                if "from" not in st[m.end(1):] and part.split(" as ")[0] in type_only:
                    continue  # on the index side, a name imported as a type, or declared as one, is no value
                values.add(part.split(" as ")[-1])
        elif st.startswith("export") or not LOCAL_STATEMENT.match(st):
            unread.append(st[:100])
    if rest:
        unread.append(rest[:100])
    if ambient and not listed and not unread:
        unread.append("no `export { ... }` statement, so TypeScript offers every top-level declaration; "
                      "add `export {};`")
    return values, unread


def is_declarations(texts, where, name):
    """A declarations text: handed under a name ending .d.ts, or its `path` or `file` ends .d.ts, or its `made`
    begins `box.py declarations`. `texts` is run.json's."""
    text = texts.get(name) if isinstance(texts, dict) and isinstance(name, str) else None
    text = text if isinstance(text, dict) else {}
    where = str(where or "")
    return where.endswith(".d.ts") or str(text.get("path") or text.get("file") or "").endswith(".d.ts") \
        or str(text.get("made") or "").startswith("box.py declarations")


def declarations_handed(run, tries):
    """The declarations texts that the attempts, each (stance, task, n), are handed."""
    return sorted({name for arm, _, n in tries for where, name in run.files_of(arm, n).items()
                   if is_declarations(run.texts, where, name)})


def names_sum(names):
    return hashlib.sha256("\n".join(sorted(str(n) for n in names)).encode()).hexdigest()


def flat(text):
    return re.sub(r"\s+", " ", text)


def check_exports(run, pristine, texts):
    """The setup gate. Each declarations text in `texts` must offer, as values, only names that the package's
    src/index.ts in the pristine exports. Or run.json must name the others exactly, under the text's "not
    exported", with a "counted" sentence that the bout's README.md or STUDY.md holds. Returns (faults, found):
    found[text] is what setup writes, under "exports checked", into the setup.json of each attempt handed it."""
    if not texts:
        return [], {}
    index = os.path.join(pristine or "", "packages", "babylon-lite", "src", "index.ts")
    if not pristine or not os.path.isfile(index):
        return [f"{', '.join(texts)}: a declarations text is to be handed, and "
                + (f"there is no {index}" if pristine else "no pristine checkout is given")
                + f" to check it against. Give --pristine, or put \"pristine\" in {LOCAL}"], {}
    exported, unread = offered_values(text_of(index))
    if unread:
        return [f"{index}: cannot read {unread[:2]}, and nothing is guessed"], {}
    faults, found, notes = [], {}, None
    for name in texts:
        offered, unread = offered_values(text_of(run.text_path(name)), ambient=True)
        if unread:
            faults.append(f"{name}: cannot read {unread[:2]}, and nothing is guessed")
            continue
        missing = sorted(offered - exported)
        found[name] = {"index sha256": sha256(index), "values": len(offered), "not exported": len(missing),
                       "names sha256": names_sum(missing)}
        said = run.texts[name].get("not exported")
        if said is None and not missing:
            continue
        if not missing:
            faults.append(f"{name}: run.json names values under \"not exported\", and the text offers none that "
                          f"src/index.ts does not export. Take the key out")
            continue
        named = said.get("names") if isinstance(said, dict) else None
        if not isinstance(named, list) or sorted(str(n) for n in named) != missing:
            got = "" if said is None else \
                f" run.json names {len(named) if isinstance(named, list) else 'no list'}, not exactly these."
            faults.append(f"{name}: offers {len(missing)} of its {len(offered)} values that the package's "
                          f"src/index.ts does not export. A student that imports one fails at that call.{got} Hand "
                          f"a text cut by `box.py declarations --public`. Or name exactly these in run.json, in the "
                          f"text's \"not exported\": {{\"names\": [...], \"counted\": \"how an attempt that calls one is "
                          f"counted\"}}, with the same sentence in the bout's README.md or STUDY.md. The names: "
                          f"{json.dumps(missing)}")
            continue
        counted = flat(str(said.get("counted") or "")).strip()
        if notes is None:
            notes = [flat(text_of(p)) for p in (os.path.join(run.dir, n) for n in NOTES) if os.path.isfile(p)]
        if len(counted) < SHORTEST or not any(counted in note for note in notes):
            faults.append(f"{name}: \"counted\" must be a sentence of {SHORTEST} characters or more that the bout's "
                          f"README.md or STUDY.md holds, and it is "
                          + ("missing" if not counted else "too short" if len(counted) < SHORTEST else "in neither"))
    return faults, found


# ------------------------------------------------------------------------------------------ declarations

def declarations(args):
    """Cut the type declarations of the library's source directories from the pristine checkout, as the
    text-only run did for `camera`. Each directory gives the .ts files directly in it. One directory gives
    each file under its own name, as before; more than one give each file under `dir/name`."""
    package = os.path.join(option(args, "pristine"), "packages", "babylon-lite")
    tsc = os.path.join(runner_modules(args), ".bin", "tsc")
    version = subprocess.run([tsc, "--version"], capture_output=True, text=True, check=False).stdout.strip()
    out = os.path.abspath(args.out)
    assert not out.startswith(REPO + os.sep), "the declarations are the makers': write them outside the repository"
    dirs = args.dirs or ["camera"]
    assert len(set(dirs)) == len(dirs), "a directory is named twice"
    for d in dirs:
        assert re.fullmatch(r"[\w.-]+(/[\w.-]+)*", d) and ".." not in d.split("/"), f"not a source directory: {d}"
        assert os.path.isdir(os.path.join(package, "src", d)), f"src/{d} is not in the pristine checkout"
    os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="decl-") as tmp:
        command = [tsc, "--ignoreConfig", "--declaration", "--emitDeclarationOnly", "--noCheck", "--skipLibCheck",
                   "--target", "ES2022", "--module", "ESNext", "--moduleResolution", "Bundler", "--rootDir", "src",
                   "--outDir", tmp] + (["--removeComments"] if args.no_comments else []) + \
            sorted(f for d in dirs for f in glob.glob(os.path.join(package, "src", d, "*.ts")))
        ran = subprocess.run(command, cwd=package, capture_output=True, text=True, check=False)
        if ran.returncode:
            sys.exit("tsc failed: " + (ran.stdout + ran.stderr)[-600:])
        names = []
        for d in dirs:
            here = os.path.join(tmp, d)
            names += [(d, n) for n in sorted(os.listdir(here), key=lambda s: s.encode())
                      if os.path.isfile(os.path.join(here, n))]
        label = (lambda d, n: n) if len(dirs) == 1 else (lambda d, n: d + "/" + n)
        texts = {(d, n): bytes_of(os.path.join(tmp, d, n)) for d, n in names}
        if args.public:
            cut = public_surface(package, runner_modules(args), tmp, names)
            texts = {k: v for k, v in cut["texts"].items() if v is not None}
            names = [k for k in names if k in texts]
        body = b"".join(b"// " + label(d, n).encode() + b"\n" + texts[(d, n)] for d, n in names)
    path = os.path.join(out, args.name + ("-public" if args.public else "")
                        + ("-bare.d.ts" if args.no_comments else ".d.ts"))
    with open(path, "wb") as f:
        f.write(body)
    got = hashlib.sha256(body).hexdigest()
    print(f"{path}: {' '.join(dirs)}: {len(names)} files, {len(body)} bytes, sha256 {got}, {version}")
    if args.public:
        say_public(cut)
        known = PUBLIC.get(tuple(dirs), {}).get(args.no_comments)
        if known and known == (len(body), got):
            print("the same size and sha256 as the text that box.py's PUBLIC names")
        elif known:
            print(f"NOT the size and sha256 that box.py's PUBLIC names for these directories ({known[0]} bytes, "
                  f"sha256 {known[1]})")
        return
    if dirs != ["camera"]:
        return
    if got == KNOWN[args.no_comments]:
        print("the same sha256 as the text-only run's README records")
    else:
        print(f"NOT the sha256 the text-only run's README records ({KNOWN[args.no_comments]})")


# The program `declarations --public` hands to node. It reads the TypeScript with the TypeScript compiler of the
# runner's node_modules: the type checker gives the names src/index.ts exports, through `export *` and `as`, and
# the parser gives each declaration of the emitted .d.ts files whole, with its overloads and its comments. It is
# kept here, in one string, so that the bench's tools stay in Python's standard library plus a node call.
PUBLIC_JS = r"""// Cut declaration files down to a package's public surface. Reads JSON on stdin:
//   {"typescript": path, "index": path to src/index.ts, "src": path to src,
//    "files": [[name in src, without .ts, path of its emitted .d.ts], ...]}
// Writes JSON on stdout: {"files": {name: text}, "dropped": [...], "renamed": [...], "kept types not exported": [...],
//   "values referred to but dropped": [...], "unknown": [...], "public": n}
const fs = require("fs");
const path = require("path");
const input = JSON.parse(fs.readFileSync(0, "utf8"));
const ts = require(input.typescript);

// 1. The public surface: every name src/index.ts exports, followed through re-exports and `as`.
const program = ts.createProgram([input.index], {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    noEmit: true, skipLibCheck: true, types: [], allowImportingTsExtensions: true,
});
const checker = program.getTypeChecker();
const index = program.getSourceFile(input.index);
const moduleSymbol = checker.getSymbolAtLocation(index);
const pub = new Map();  // "file\0original name" -> {names: [public names], typeOnly: bool}
let publicCount = 0;
for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    publicCount++;
    let target = exported;
    if (exported.flags & ts.SymbolFlags.Alias) target = checker.getAliasedSymbol(exported);
    const typeOnly = !!checker.getTypeOnlyAliasDeclaration?.(exported);
    for (const decl of target.declarations || []) {
        const file = path.relative(input.src, decl.getSourceFile().fileName).replace(/\\/g, "/").replace(/\.ts$/, "");
        // A default export (`export { default as X }`): its symbol is named "default", and the text declares it under
        // its own name, so it is looked up by that. A default with no name of its own stops the cut further on.
        const own = target.name === "default" && decl.name && ts.isIdentifier(decl.name) ? decl.name.text : target.name;
        const key = file + "\0" + own;
        const was = pub.get(key) || {names: [], typeOnly: true};
        if (!was.names.includes(exported.name)) was.names.push(exported.name);
        was.typeOnly = was.typeOnly && typeOnly;
        pub.set(key, was);
    }
}

// 2. Each emitted file's top-level statements.
const VALUE = new Set([ts.SyntaxKind.FunctionDeclaration, ts.SyntaxKind.VariableStatement,
    ts.SyntaxKind.ClassDeclaration, ts.SyntaxKind.EnumDeclaration]);
const TYPE = new Set([ts.SyntaxKind.InterfaceDeclaration, ts.SyntaxKind.TypeAliasDeclaration]);
const files = new Map();
const unknown = [], reexports = [];
for (const [name, dts] of input.files) {
    const text = fs.readFileSync(dts, "utf8");
    const sf = ts.createSourceFile(name + ".d.ts", text, ts.ScriptTarget.ES2022, true);
    const decls = new Map();   // local name -> [statements]
    const imports = new Map(); // local name -> [file name in src or null, imported name]
    const local = [];          // `export { a };` statements
    for (const st of sf.statements) {
        if (VALUE.has(st.kind) || TYPE.has(st.kind)) {
            let names;
            if (st.kind === ts.SyntaxKind.VariableStatement) {
                names = st.declarationList.declarations.map(d => ts.isIdentifier(d.name) ? d.name.text : null);
                if (names.length !== 1 || names[0] === null) { unknown.push(`${name}: a variable statement of ${names.length} names`); continue; }
            } else if (!st.name) { unknown.push(`${name}: a declaration with no name`); continue; }
            else names = [st.name.text];
            st._kf = {name: names[0], value: VALUE.has(st.kind)};
            if (!decls.has(names[0])) decls.set(names[0], []);
            decls.get(names[0]).push(st);
        } else if (ts.isImportDeclaration(st)) {
            const spec = st.moduleSpecifier.text;
            const from = spec.startsWith(".") ? path.posix.normalize(path.posix.join(path.posix.dirname(name), spec)).replace(/\.js$/, "") : null;
            const clause = st.importClause;
            if (clause && clause.namedBindings && ts.isNamedImports(clause.namedBindings) && !clause.name)
                for (const el of clause.namedBindings.elements)
                    imports.set(el.name.text, [from, (el.propertyName || el.name).text]);
            else unknown.push(`${name}: an import of another form: ${st.getText(sf)}`);
        } else if (ts.isExportDeclaration(st) && !st.moduleSpecifier && st.exportClause && ts.isNamedExports(st.exportClause) && st.exportClause.elements.length === 0) {
            // `export {};`, which marks the file as a module
        } else if (ts.isExportDeclaration(st) && st.moduleSpecifier) {
            // `export { a } from "./b.js"` declares nothing: it goes, and is listed. The package's own surface is
            // read from src/index.ts, and what the line names is declared where it points.
            reexports.push({file: name, line: st.getText(sf)});
            st._kf = {reexport: true};
        } else if (ts.isExportDeclaration(st) && !st.moduleSpecifier && st.exportClause && ts.isNamedExports(st.exportClause)) {
            local.push(st);  // `export { a };`: sorted below, once every import of the file is known
        } else unknown.push(`${name}: a statement of kind ${ts.SyntaxKind[st.kind]}: ${st.getText(sf).slice(0, 120)}`);
    }
    // `export { a };` where each name is imported by a relative path is a re-export written in two lines, and
    // declares nothing: it goes, and is listed, as `export { a } from "./b.js"` does. A list that names anything
    // else, a declaration of its own file or a name imported from a package, is not sorted. (Added 2026-12-14 by Claude Opus 5.5, for #33: the
    // scene's light/area-light-emission-setup.ts holds `export { clearAreaLightEmission };`.)
    for (const st of local) {
        const own = st.exportClause.elements.filter(e => {
            const imp = imports.get((e.propertyName || e.name).text);
            return !(imp && imp[0]);
        });
        if (own.length) unknown.push(`${name}: an export list that names a name not imported by a relative path: ${st.getText(sf).slice(0, 120)}`);
        else { reexports.push({file: name, line: st.getText(sf)}); st._kf = {reexport: true}; }
    }
    files.set(name, {name, text, sf, decls, imports});
}

// 3. What stays: the public values and types, then every type a kept declaration refers to, until nothing changes.
// Each reference is [how, name, identifier, file]: file is null for a name in scope, and the file in the text that an
// import("./x.js").T type names (tsc writes these for inferred types; added 2026-11-19 after a review).
function refs(node, out, here) {
    const leftmost = n => { while (ts.isQualifiedName(n)) n = n.left; while (ts.isPropertyAccessExpression(n)) n = n.expression; return n; };
    const visit = n => {
        if (ts.isImportTypeNode(n)) {
            const arg = n.argument;
            const spec = ts.isLiteralTypeNode(arg) && ts.isStringLiteral(arg.literal) ? arg.literal.text : null;
            if (spec === null || !n.qualifier) unknown.push(`${here}: an import type of another form: ${n.getText()}`);
            else if (spec.startsWith(".")) {
                const from = path.posix.normalize(path.posix.join(path.posix.dirname(here), spec)).replace(/\.js$/, "");
                const id = leftmost(n.qualifier);
                if (ts.isIdentifier(id)) out.push([n.isTypeOf ? "value" : "type", id, from]);
            }
            for (const t of n.typeArguments || []) visit(t);
            return;
        }
        if (ts.isTypeReferenceNode(n)) out.push(["type", leftmost(n.typeName)]);
        else if (ts.isExpressionWithTypeArguments(n)) out.push(["type", leftmost(n.expression)]);
        else if (ts.isTypeQueryNode(n)) out.push(["value", leftmost(n.exprName)]);
        ts.forEachChild(n, visit);
    };
    visit(node);
    return out.filter(([, id]) => ts.isIdentifier(id)).map(([how, id, from]) => [how, id.text, id, from || null]);
}
function resolve(file, local, from) {  // [file, name] of a declaration in the text, or null
    if (from) return files.has(from) && files.get(from).decls.has(local) ? [from, local] : null;
    if (file.decls.has(local)) return [file.name, local];
    const imp = file.imports.get(local);
    if (imp && imp[0] && files.has(imp[0]) && files.get(imp[0]).decls.has(imp[1])) return [imp[0], imp[1]];
    return null;
}
const keep = new Set(), why = new Map(), dropped = [], renamed = [], notExported = [], valuesDropped = new Set();
const work = [];
for (const file of files.values())
    for (const [local, sts] of file.decls) {
        const p = pub.get(file.name + "\0" + local);
        const isValue = sts.some(s => s._kf.value);
        if (p && !(isValue && p.typeOnly)) { keep.add(file.name + "\0" + local); work.push([file, local]); }
    }
while (work.length) {
    const [file, local] = work.pop();
    for (const st of file.decls.get(local))
        for (const [how, ref, , from] of refs(st, [], file.name)) {
            const at = resolve(file, ref, from);
            if (!at) continue;
            const key = at[0] + "\0" + at[1];
            if (keep.has(key)) continue;
            const target = files.get(at[0]);
            const isValue = target.decls.get(at[1]).some(s => s._kf.value);
            if (isValue) { valuesDropped.add(`${at[0]}: ${at[1]}, referred to by ${file.name}: ${local}`); continue; }
            keep.add(key);
            why.set(key, `${file.name}: ${local}`);
            work.push([target, at[1]]);
        }
}

function publicName(at) {  // the public name of a kept declaration, when it is not its own name
    const p = pub.get(at[0] + "\0" + at[1]);
    return p && !p.names.includes(at[1]) ? p.names[0] : null;
}
// 4. The text of each file, cut down. A kept name that the package exports under another name takes that name.
const out = {};
for (const file of files.values()) {
    const cuts = [];  // [start, end, replacement]
    const lineRange = st => {
        const text = file.text;
        let start = st.getFullStart();
        while (start < st.getStart(file.sf) && /\s/.test(text[start])) start++;
        while (start > 0 && text[start - 1] !== "\n") start--;
        let end = st.getEnd();
        while (end < text.length && text[end] !== "\n") end++;
        return [start, Math.min(end + 1, text.length)];
    };
    const used = new Set();
    let kept = 0;
    for (const [local, sts] of file.decls) {
        const key = file.name + "\0" + local;
        if (!keep.has(key)) {
            const p = pub.get(key);
            dropped.push({file: file.name, name: local, kind: sts[0]._kf.value ? "value" : "type",
                          declarations: sts.length, "exported only as a type": !!p});
            for (const st of sts) { const [a, b] = lineRange(st); cuts.push([a, b, ""]); }
            continue;
        }
        kept++;
        for (const st of sts) for (const [, r, id, from] of refs(st, [], file.name)) {
            if (!from) used.add(r);
            const at = resolve(file, r, from);
            const to = at && publicName(at);
            if (to && r === at[1]) cuts.push([id.getStart(file.sf), id.getEnd(), to]);
        }
        const p = pub.get(key);
        if (!p) notExported.push({file: file.name, name: local, "kept because": why.get(key)});
        else if (!p.names.includes(local)) {
            const asDefault = sts.some(st => (st.modifiers || []).some(m => m.kind === ts.SyntaxKind.DefaultKeyword));
            renamed.push({file: file.name, name: local, "public name": p.names[0], "was the default export": asDefault});
            for (const st of sts) {
                const id = st.kind === ts.SyntaxKind.VariableStatement ? st.declarationList.declarations[0].name : st.name;
                cuts.push([id.getStart(file.sf), id.getEnd(), p.names[0]]);
                // The package exports it by name, so it is no longer the file's default: `default ` goes.
                for (const m of st.modifiers || []) if (m.kind === ts.SyntaxKind.DefaultKeyword) {
                    let e = m.getEnd();
                    while (e < file.text.length && file.text[e] === " ") e++;
                    cuts.push([m.getStart(file.sf), e, ""]);
                }
            }
        }
    }
    for (const st of file.sf.statements) {
        if (st._kf && st._kf.reexport) { const [a, b] = lineRange(st); cuts.push([a, b, ""]); continue; }
        if (!ts.isImportDeclaration(st) || !st.importClause || !st.importClause.namedBindings) continue;
        const els = st.importClause.namedBindings.elements;
        const left = els.filter(e => used.has(e.name.text));
        const text = e => {  // the element, with the public name of what it imports when that was renamed
            const imp = file.imports.get(e.name.text);
            const to = imp && imp[0] && publicName([imp[0], imp[1]]);
            if (!to) return e.getText(file.sf);
            return e.propertyName ? `${to} as ${e.name.text}` : to;
        };
        if (left.length === els.length && left.every(e => text(e) === e.getText(file.sf))) continue;
        const [a, b] = lineRange(st);
        if (!left.length) { cuts.push([a, b, ""]); continue; }
        const head = st.importClause.isTypeOnly ? "import type " : "import ";
        cuts.push([a, b, `${head}{ ${left.map(text).join(", ")} } from ${st.moduleSpecifier.getText(file.sf)};\n`]);
    }
    cuts.sort((x, y) => y[0] - x[0]);
    let text = file.text;
    for (const [a, b, r] of cuts) text = text.slice(0, a) + r + text.slice(b);
    out[file.name] = kept ? text : null;
}

// 5. No kept declaration refers to a declaration of the text that is gone, unless it is noted as a value above.
const dangling = [];
for (const file of files.values())
    for (const [local, sts] of file.decls) {
        if (!keep.has(file.name + "\0" + local)) continue;
        for (const st of sts) for (const [, r, , from] of refs(st, [], file.name)) {
            const at = resolve(file, r, from);
            if (at && !keep.has(at[0] + "\0" + at[1]) && !files.get(at[0]).decls.get(at[1]).some(s => s._kf.value))
                dangling.push(`${file.name}: ${local} refers to ${at[0]}: ${at[1]}, which is gone`);
        }
    }

// 6. The whole text must still parse as declarations.
const parsed = {};
for (const [name, text] of Object.entries(out)) {
    if (text === null) continue;
    const sf = ts.createSourceFile(name + ".d.ts", text, ts.ScriptTarget.ES2022, true);
    parsed[name] = sf.parseDiagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
}
process.stdout.write(JSON.stringify({files: out, dropped, renamed, "kept types not exported": notExported,
    "values referred to but dropped": [...valuesDropped], unknown, "re-exports dropped": reexports, "public names": publicCount,
    "parse errors": parsed, "dangling": dangling, "typescript": ts.version}));
"""


def public_surface(package, modules, tmp, names):
    """The emitted .d.ts files cut down to what the package's src/index.ts exports. See `declarations`."""
    given = {"typescript": os.path.join(modules, "typescript"), "index": os.path.join(package, "src", "index.ts"),
             "src": os.path.join(package, "src"),
             "files": [[d + "/" + n[:-len(".d.ts")], os.path.join(tmp, d, n)] for d, n in names]}
    assert all(n.endswith(".d.ts") for _, n in names), "tsc wrote a file that is not a .d.ts"
    script = os.path.join(tmp, "public.cjs")
    write_text(script, PUBLIC_JS)
    ran = subprocess.run(["node", script], input=json.dumps(given), capture_output=True, text=True, check=False)
    if ran.returncode:
        sys.exit("box.py: the public cut failed: " + (ran.stdout + ran.stderr)[-1200:])
    cut = json.loads(ran.stdout)
    if cut["unknown"]:
        sys.exit("box.py: the public cut met statements it does not know how to sort, so it wrote nothing:\n  "
                 + "\n  ".join(cut["unknown"]))
    if cut["dangling"]:
        sys.exit("box.py: the public cut left a kept declaration referring to a type that is gone, so it wrote "
                 "nothing:\n  " + "\n  ".join(cut["dangling"]))
    bad = {name: errors for name, errors in cut["parse errors"].items() if errors}
    if bad:
        sys.exit(f"box.py: the cut text does not parse as declarations: {bad}")
    by_name = {d + "/" + n[:-len(".d.ts")]: (d, n) for d, n in names}
    cut["texts"] = {by_name[k]: (None if v is None else v.encode()) for k, v in cut.pop("files").items()}
    return cut


def say_public(cut):
    dropped = cut["dropped"]
    print(f"public surface: src/index.ts exports {cut['public names']} names; read with TypeScript {cut['typescript']}")
    print(f"dropped {len(dropped)} names, {sum(d['declarations'] for d in dropped)} declarations with their "
          f"overloads: {sum(d['kind'] == 'value' for d in dropped)} functions, constants, classes or enums, "
          f"{sum(d['kind'] == 'type' for d in dropped)} types or interfaces")
    for d in dropped:
        print(f"  dropped {d['kind']} {d['file']}: {d['name']}" + (f" ({d['declarations']} declarations)"
                                                                  if d["declarations"] > 1 else "")
              + (": src/index.ts exports it with `export type` only, so no value of it can be imported"
                 if d["exported only as a type"] else ""))
    gone = [n for (_, n), text in cut["texts"].items() if text is None]
    if gone:
        print(f"files left out, nothing in them stays: {' '.join(gone)}")
    for r in cut["re-exports dropped"]:
        print(f"  dropped a line that re-exports and declares nothing, {r['file']}: {r['line']}")
    for r in cut["renamed"]:
        print(f"  renamed {r['file']}: {r['name']} to its public name {r['public name']}"
              + (", and it is no longer marked as the file's default export" if r.get("was the default export") else ""))
    print(f"kept types the package does not itself export: {len(cut['kept types not exported'])}")
    for k in cut["kept types not exported"]:
        print(f"  kept {k['file']}: {k['name']}, which {k['kept because']} refers to")
    for v in cut["values referred to but dropped"]:
        print(f"  NOTE: a kept declaration refers to a value that is not public: {v}")
    print("every file of the cut text parses as declarations (the TypeScript parser reports no syntax error)")


# ------------------------------------------------------------------------------------------------ setup

class TextChanged(Exception):
    pass


def make_box(run, arm, task, n, box, handed_at_setup=None):
    """Make the box new. With `handed_at_setup` (setup.json's files), a text whose sha256 is no longer the one
    handed over at setup stops it, before anything is removed."""
    for was in handed_at_setup or []:
        source = run.text_path(was["text"])
        now = sha256(source) if os.path.isfile(source) else "missing"
        if now != was["sha256"]:
            raise TextChanged(f"text {was['text']} is now {now[:12]}, at setup it was {was['sha256'][:12]}")
    if os.path.exists(box):
        shutil.rmtree(box)
    os.makedirs(box)
    shutil.copytree(os.path.join(run.set, "app"), os.path.join(box, "app"))
    os.makedirs(os.path.join(box, "app", "src"), exist_ok=True)
    start = task_file(run.set, task, "start.txt")
    if os.path.exists(start):
        # A task that changes a file that is there already: start.txt names that file, from the set's root, and
        # it is put at the path file.txt names. Added 2026-11-20, for runs/_across/2026-11-20-patch/set.
        target = os.path.join(box, "app", text_of(task_file(run.set, task, "file.txt")).strip())
        os.makedirs(os.path.dirname(target), exist_ok=True)
        shutil.copy(os.path.join(run.set, text_of(start).strip()), target)
    handed = []
    for where, name in sorted(run.files_of(arm, n).items()):
        source, target = run.text_path(name), os.path.join(box, "app", where)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        shutil.copy(source, target)
        handed.append({"in app as": where, "text": name, "sha256": sha256(source), "bytes": os.path.getsize(source)})
    return handed


def request_of(run, arm, task, box):
    form = text_of(os.path.join(run.dir, run.cfg.get("request", "request.md")))
    guide = (run.arms[arm].get("guide") or "").strip()
    form = form.replace("@GUIDE@", guide) if guide else re.sub(r"@GUIDE@\n?\n?", "", form)
    ask = text_of(task_file(run.set, task, "ask.md")).strip()
    return form.replace("@ASK@", ask).replace("@BOX@", box).rstrip("\n") + "\n"


def holds_of(run, arm, task):
    """What a stance with "holds" puts in front of its reader in place of the task's file: the text of the task's
    holds/<name>.md, with its sha256 and size. None for a stance with no "holds". Added 2026-11-20."""
    name = run.arms[arm].get("holds")
    if not name:
        return None
    assert re.fullmatch(r"[a-z][a-z-]*", name), f"{arm}: holds must be a plain word, not {name!r}"
    path = task_file(run.set, task, os.path.join("holds", name + ".md"))
    if not os.path.isfile(path):
        sys.exit(f"box.py: {arm} holds `{name}`, and task {task} has no holds/{name}.md; "
                 "`bench/holds.py make` writes them")
    return {"name": name, "sha256": sha256(path), "bytes": os.path.getsize(path), "path": path}


def command_of(arm_cfg):
    """The launch command, with the request left out."""
    return ["claude", "-p", "@REQUEST@", "--system-prompt", SYSTEM,
            "--settings", '{"attribution":{"commit":"","pr":""}}', "--setting-sources", "", "--strict-mcp-config",
            "--model", arm_cfg["model"], "--effort", arm_cfg["effort"], "--tools", "Read", "Write",
            "--permission-mode", "acceptEdits", "--output-format", "stream-json", "--verbose",
            "--no-session-persistence"]


def setup(args):
    run = Run(args.run)
    bad = check_texts(run)
    if bad:
        sys.exit("box.py: nothing was set up, a text does not match:\n  " + "\n  ".join(bad))
    boxes = option(args, "boxes", "/home/dev")
    assert not boxes.startswith(REPO + os.sep), "the boxes must be outside the repository"
    pending = []  # (arm, task, n) of each try with no setup.json yet
    for arm, cfg in run.arms.items():
        assert cfg.get("model") in MODEL_WORDS or cfg.get("model") == ONE_SHOT, \
            f"{arm}: model must be one of {list(MODEL_WORDS) + [ONE_SHOT]}"
        only = cfg.get("tasks")  # an arm may be given some of the run's tasks only (added 2026-11-20)
        assert only is None or set(only) <= set(run.tasks()), f"{arm}: \"tasks\" names a task the run has not"
        for task in run.tasks():
            if only is not None and task not in only:
                continue
            for n in range(1, int(cfg.get("tries", 1)) + 1):
                if not os.path.exists(os.path.join(run.try_dir(arm, task, n), "setup.json")):
                    pending.append((arm, task, n))
    if not pending:
        print(f"0 tries set up now; {len(run.all_tries())} set up in all")
        return
    # Only the declarations texts these tries are handed are checked, so a run set up before is not refused now.
    # The pristine is needed only when there is one. Added 2026-12-07 by Claude Opus 5.5.
    pristine = getattr(args, "pristine", None) or local().get("pristine")
    bad, checked = check_exports(run, pristine and os.path.abspath(pristine), declarations_handed(run, pending))
    if bad:
        sys.exit("box.py: nothing was set up, a declarations text did not pass the export check:\n  "
                 + "\n  ".join(bad))
    for name, found in checked.items():
        print(f"exports checked: {name} offers {found['values']} values; src/index.ts does not export "
              f"{found['not exported']} of them" + (", and run.json names those" if found["not exported"] else ""))
    # Every try is made ready and checked before any is written, so a setup that stops writes nothing. Changed
    # 2026-12-10 by Claude Opus 5.5: it wrote each try in turn, so a stop at a later try left the earlier written.
    # A stop, or any error, before the writing removes every box made so far.
    ready, noted, made = [], set(), []
    try:
        ready_tries(run, pending, boxes, checked, ready, noted, made)
    except BaseException:
        for box in made:
            if os.path.isdir(box):
                shutil.rmtree(box)
        raise
    for kept, request, setup_json, _ in ready:
        os.makedirs(kept, exist_ok=True)
        write_text(os.path.join(kept, "request.md"), request)
        write_json(os.path.join(kept, "setup.json"), setup_json)
    print(f"{len(ready)} tries set up now; {len(run.all_tries())} set up in all")


def ready_tries(run, pending, boxes, checked, ready, noted, made):
    """Make the box, the request and setup.json of each pending attempt, and check them, writing nothing in the
    repository. Each box goes into `made` before it is made, and each ready attempt into `ready`."""

    for arm, task, n in pending:
        cfg = run.arms[arm]
        kept = run.try_dir(arm, task, n)
        while True:
            box = os.path.join(boxes, secrets.token_hex(3))
            if not os.path.exists(box):
                break
        made.append(box)
        handed = make_box(run, arm, task, n, box)
        request = request_of(run, arm, task, box)
        held = holds_of(run, arm, task)
        # A task id, or an arm's name that is not a plain word, must not reach the subject through the
        # form. An arm called by a plain word ("none") is only noted: the word is common in English.
        mine = (run.arms[arm].get("guide") or "") + text_of(task_file(run.set, task, "ask.md"))
        seen = request + (text_of(held["path"]) if held else "")
        hits = [t for t in set_tasks(run.set) + list(run.arms)
                if re.search(r"(?<![\w-])" + re.escape(t) + r"(?![\w-])", seen) and t not in mine]
        named = [t for t in hits if t not in run.arms or not re.fullmatch(r"[a-z]+", t)]
        if named:
            sys.exit(f"box.py: the request for {arm}/{task}/{n} would name {named}. Nothing written. Stopped.")
        for word in sorted(set(hits) - set(named) - noted):
            noted.add(word)
            print(f"note: the request holds the word {word!r}, which is also a stance's name")
        one_shot = cfg["model"] == ONE_SHOT
        setup_json = {"arm": arm, "task": task, "n": n, "box": box, "model": cfg["model"],
                      "effort": cfg.get("effort") if one_shot else cfg["effort"], "files": handed,
                      "command": "small.py launch: one message, one reply" if one_shot else command_of(cfg),
                      "ask sha256": sha256(task_file(run.set, task, "ask.md")),
                      "set up": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                      "launches": 0, "relaunches": 0, "did not run": [], "forgotten": []}
        if held:
            setup_json["holds"] = {k: v for k, v in held.items() if k != "path"}
        its_checks = {f["text"]: checked[f["text"]] for f in handed if f["text"] in checked}
        if its_checks:
            setup_json["exports checked"] = its_checks  # a count and a sha256 for each text, not the names
        found = [f"{name} holds {', '.join(f)}" for name, f in (
            ("request.md", private_in(request)), ("setup.json", private_in(json.dumps(setup_json))))
            if f]
        if found:
            sys.exit(f"box.py: privacy: for {arm}/{task}/{n}, {'; '.join(found)}. Nothing written. Stopped.")
        ready.append((kept, request, setup_json, box))


# ------------------------------------------------------------------------------------------------- privacy

SECRETS = ("CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_ACCOUNT_UUID", "CLAUDE_CODE_ORGANIZATION_UUID",
           "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID")
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
MODEL_ID = re.compile(r"claude-(?:[\w.]+-)*?(?:haiku|sonnet|opus|fable)", re.IGNORECASE)
# An address at a name kept for examples (RFC 2606 and RFC 6761) is made up, and a task's check may need one: the
# patch set's notices file reaches hirers by email, and its checks' output prints such addresses when a case fails.
# Added 2026-11-22. Any other address still stops.
EXAMPLE_DOMAIN = re.compile(r"(?:^|\.)(?:example|test|invalid|localhost)$|(?:^|\.)example\.(?:com|net|org)$",
                            re.IGNORECASE)


def private_in(text):
    """What in the text must not go into the repository: a list of kinds, never the value itself."""
    found = []
    for name in SECRETS:
        value = os.environ.get(name) or ""
        if len(value) >= 4 and value in text:
            found.append(f"the value of {name}")
    if "claude.ai/code/" + "session_" in text:  # split, so this file does not hold what it looks for
        found.append("a session link")
    if any(m.group(0).lower() != "noreply@anthropic.com" and not EXAMPLE_DOMAIN.search(m.group(0).split("@")[1])
           for m in EMAIL.finditer(text)):
        found.append("an email address")
    if MODEL_ID.search(text):
        found.append("a model identifier")
    return found


def scan_tree(root):
    """(path relative to root, what it holds) for each file that holds something private."""
    out = []
    for folder, _, files in os.walk(root):
        for name in files:
            path = os.path.join(folder, name)
            if os.path.islink(path):
                continue
            text = text_of(path)
            found = private_in(text)
            if found:
                out.append((os.path.relpath(path, root), found))
    return out


def scan(args):
    bad = 0
    for path in args.files:
        found = private_in(text_of(path))
        bad += bool(found)
        print(f"{'STOP' if found else 'ok  '} {path}" + (": " + "; ".join(found) if found else ""))
    sys.exit(1 if bad else 0)


# ------------------------------------------------------------------------------------------- the stream

def events(path):
    with open(path, encoding="utf-8", errors="replace") as f:
        for raw in f:
            try:
                entry = json.loads(raw)
            except ValueError:
                continue
            if isinstance(entry, dict):
                yield entry


def cut(text, n):
    text = text if isinstance(text, str) else json.dumps(text)
    return text[:n]


def result_text(block):
    body = block.get("content")
    if isinstance(body, str):
        return body
    return "".join(b.get("text") or "" for b in body or [] if isinstance(b, dict))


def model_words(model):
    for key, words in MODEL_WORDS.items():
        if key in (model or "").lower():
            return words
    return "a model the tool does not know"


def inside(path, root):
    return path == root or path.startswith(root + os.sep)


PATH_KEYS = ("file_path", "path", "notebook_path")


def where_it_points(box, value):
    """The path a tool would open: `~` is the home directory, as the Read and Write tools take it."""
    return os.path.normpath(os.path.join(box, os.path.expanduser(value)))


def read_stream(path, box):
    """(steps, record, the result event) from a student's raw stream.

    One message of the model can come as several events, with tool results between them. Each run of events
    with no result between them is one step, in the order of the stream; the steps of one message share its
    number. The tokens of a step are what the request held when the message began (input, cache write, cache
    read). The stream gives no message's own output tokens: each event of a message carries the same early
    count. Only the result event's sum of output tokens is kept, in record.json."""
    steps, messages, by_id, models = [], {}, {}, []
    result, empty_thinking = None, 0
    detectors = {"read outside the box": [], "named a path outside the box": [], "wrote outside app": []}
    for entry in events(path):
        kind = entry.get("type")
        if kind == "result":
            result = entry
            continue
        if kind not in ("assistant", "user"):
            continue  # no system events, no init event, no telemetry
        message = entry.get("message") or {}
        content = message.get("content")
        if kind == "assistant":
            if message.get("model"):
                models.append(message["model"])
            mid = message.get("id") or f"m{len(messages)}"
            if mid not in messages:
                usage = message.get("usage") or {}
                messages[mid] = {"input": usage.get("input_tokens", 0),
                                 "cache write": usage.get("cache_creation_input_tokens", 0),
                                 "cache read": usage.get("cache_read_input_tokens", 0)}
            if not (steps and steps[-1].get("id") == mid):
                steps.append({"id": mid, "message": list(messages).index(mid) + 1, "text": [], "reasoning": [],
                              "calls": [], "tokens when it began": messages[mid]})
            step = steps[-1]
            for block in content if isinstance(content, list) else []:
                if not isinstance(block, dict):
                    continue
                if block.get("type") == "text":
                    step["text"].append(block.get("text") or "")
                elif block.get("type") == "redacted_thinking":
                    step["reasoning"].append("(redacted)")
                elif block.get("type") == "thinking":
                    if block.get("thinking"):
                        step["reasoning"].append(block["thinking"])
                    else:
                        empty_thinking += 1
                elif block.get("type") == "tool_use":
                    given = dict(block.get("input") or {})
                    if isinstance(given.get("content"), str):
                        body = given["content"].encode()
                        given["content"] = {"first 200 bytes": body[:200].decode("utf-8", "replace"),
                                            "bytes": len(body), "sha256": hashlib.sha256(body).hexdigest()}
                    call = {"tool": block.get("name"), "input": given}
                    step["calls"].append(call)
                    by_id[block.get("id")] = (call, block)
                    for key in PATH_KEYS:
                        value = (block.get("input") or {}).get(key)
                        if isinstance(value, str) and value:
                            target = where_it_points(box, value)
                            if not inside(target, box):
                                detectors["named a path outside the box"].append(f"{block.get('name')} {target}")
                            if block.get("name") == "Write" and not inside(target, os.path.join(box, "app")):
                                detectors["wrote outside app"].append(target)
        else:
            for block in content if isinstance(content, list) else []:
                if isinstance(block, dict) and block.get("type") == "tool_result":
                    text = result_text(block)
                    got = {"result of": block.get("tool_use_id") in by_id and by_id[block["tool_use_id"]][0]["tool"],
                           "error": bool(block.get("is_error")), "length": len(text), "first 300 bytes":
                               text.encode()[:300].decode("utf-8", "replace")}
                    steps.append({"tool result": got})
                    if block.get("tool_use_id") in by_id:
                        call, use = by_id[block["tool_use_id"]]
                        target = (use.get("input") or {}).get("file_path")
                        if call["tool"] == "Read" and isinstance(target, str) and not block.get("is_error"):
                            target = where_it_points(box, target)
                            if not inside(target, box):
                                detectors["read outside the box"].append(target)
    for step in steps:
        step.pop("id", None)
    first = next(iter(messages.values()), {})
    usage = (result or {}).get("usage") or {}
    record = {
        "model": model_words(models[0] if models else ""),
        "turns": (result or {}).get("num_turns"),
        "messages": len(messages),
        "tokens": {"input": usage.get("input_tokens", sum(m["input"] for m in messages.values())),
                   "cache write": usage.get("cache_creation_input_tokens",
                                            sum(m["cache write"] for m in messages.values())),
                   "cache read": usage.get("cache_read_input_tokens",
                                           sum(m["cache read"] for m in messages.values())),
                   "output": usage.get("output_tokens"),
                   "of the output, thinking": (usage.get("output_tokens_details") or {}).get("thinking_tokens"),
                   "first request": sum(first.get(k, 0) for k in ("input", "cache write", "cache read"))},
        "cost in dollars, as the stream reports it": (result or {}).get("total_cost_usd"),
        "seconds": round(((result or {}).get("duration_ms") or 0) / 1000, 1),
        "reasoning text in the stream": any(s.get("reasoning") for s in steps),
        "thinking blocks with no text": empty_thinking,
        "one model": len(set(models)) <= 1,
        "detectors": detectors,
        "spoiled": bool(detectors["read outside the box"]),
    }
    return steps, record, result


# -------------------------------------------------------------------------------------------------- keep

def keep_try(run, kept, steps, record, report):
    """Copy the box's app and write the kept files, after the privacy check passes on every one of them."""
    made = json_of(os.path.join(kept, "setup.json"))
    box = made["box"]
    with tempfile.TemporaryDirectory(prefix="keep-") as stage:
        app = os.path.join(box, "app")
        if os.path.isdir(app):
            shutil.copytree(app, os.path.join(stage, "app"), symlinks=True,
                            ignore=shutil.ignore_patterns("node_modules"))
        states = {}
        for handed in made["files"]:
            there = os.path.join(stage, "app", handed["in app as"])
            state = "gone" if not os.path.exists(there) else \
                "as handed over" if sha256(there) == handed["sha256"] else "changed"
            states[handed["in app as"]] = state
            if state == "as handed over":
                os.remove(there)  # the text is kept by its sha256, not by its words
        record["texts when the subject finished"] = states
        record["relaunches"] = made.get("relaunches", 0)
        write_text(os.path.join(stage, "report.txt"), (report or "").rstrip("\n") + "\n")
        write_json(os.path.join(stage, "record.json"), record)
        write_json(os.path.join(stage, "steps.json"), steps)
        found = scan_tree(stage)
        if found:
            return "privacy: " + "; ".join(f"{p} holds {', '.join(f)}" for p, f in found)
        for name in ("app",) + KEPT_FILES:
            target = os.path.join(kept, name)
            if os.path.isdir(target):
                shutil.rmtree(target)
            elif os.path.exists(target):
                os.remove(target)
        for name in os.listdir(stage):
            shutil.move(os.path.join(stage, name), os.path.join(kept, name))
    return None


def not_run(kept, reason):
    """An attempt that did not run: write the reason down. Its box is made again when it is launched again."""
    made = json_of(os.path.join(kept, "setup.json"))
    made["did not run"].append({"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "reason": reason})
    write_json(os.path.join(kept, "setup.json"), made)


def is_kept(kept):
    return os.path.exists(os.path.join(kept, "record.json"))


# The subjects running now. When the launcher is stopped it stops them too, so that none goes on writing into
# a box after the launcher has gone.
RUNNING, STOPPING = set(), threading.Event()


def stop_all(signum, _frame):
    STOPPING.set()
    with PRINT:
        for process in list(RUNNING):
            process.kill()
    raise SystemExit(f"box.py: stopped by signal {signum}; the students it had started were stopped too")


def launch_one(run, args, kept):
    made = json_of(os.path.join(kept, "setup.json"))
    arm, task, n, box = made["arm"], made["task"], made["n"], made["box"]
    where = f"{arm}/{task}/{n}"
    raw = run.raw_dir(args, arm, task, n)
    os.makedirs(raw, exist_ok=True)
    before = made.get("launches", len(made["did not run"]))
    if before:
        # A launch before this one ended without a kept try. One whose launcher was stopped left no reason.
        if before > len(made["did not run"]) + len(made.get("forgotten", [])):
            made["did not run"].append({"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                                        "reason": "the launcher was stopped before the subject ended"})
        try:
            make_box(run, arm, task, n, box, made["files"])
        except TextChanged as err:
            write_json(os.path.join(kept, "setup.json"), made)
            say(f"not launched {where}: {err}")
            return False
        for name in ("record.jsonl", "stderr.txt"):  # the earlier launch's stream is kept beside the new one
            if os.path.exists(os.path.join(raw, name)):
                os.replace(os.path.join(raw, name), os.path.join(raw, f"launch{before}-{name}"))
    made["launches"], made["relaunches"] = before + 1, before
    write_json(os.path.join(kept, "setup.json"), made)
    request = text_of(os.path.join(kept, "request.md")).rstrip("\n")
    command = [request if w == "@REQUEST@" else w for w in made["command"]]
    env = {k: v for k, v in os.environ.items() if k != "CLAUDE_CODE_USER_EMAIL"}
    start = time.time()
    reason = None
    with open(os.path.join(raw, "record.jsonl"), "w") as out, open(os.path.join(raw, "stderr.txt"), "w") as err:
        with PRINT:
            if STOPPING.is_set():
                return False
            process = subprocess.Popen(command, cwd=box, env=env, stdin=subprocess.DEVNULL, stdout=out, stderr=err)
            RUNNING.add(process)
        try:
            code = process.wait(timeout=args.timeout)
            if code:
                reason = f"the process ended with {code}"
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
            reason = f"timed out after {args.timeout} s"
        finally:
            RUNNING.discard(process)
    if STOPPING.is_set():
        return False  # the next launch writes the reason down
    steps, record, result = read_stream(os.path.join(raw, "record.jsonl"), box)
    if not reason and (not result or result.get("subtype") != "success" or result.get("is_error")):
        reason = "no result event of subtype success" + (f" (it was {result.get('subtype')})" if result else "")
    if reason:
        not_run(kept, reason)
        say(f"did not run {where}: {reason}")
        return False
    if not record.get("one model"):
        reason = "the stream names more than one model"
    record["wall seconds"] = round(time.time() - start, 1)
    record["played by hand"] = False
    fault = reason or keep_try(run, kept, steps, record, result.get("result"))
    if fault:
        not_run(kept, fault)
        say(f"did not run {where}: NOTHING KEPT, {fault}")
        return False
    d = record["detectors"]
    say(f"kept {where}: {record['seconds']} s, {record['turns']} turns, "
        f"first request {record['tokens']['first request']} tokens, output {record['tokens']['output']}"
        + (f", relaunch {record['relaunches']}" if record["relaunches"] else "")
        + (", SPOILED" if record["spoiled"] else "")
        + (f", named outside {len(d['named a path outside the box'])}" if d["named a path outside the box"] else "")
        + (f", wrote outside app {len(d['wrote outside app'])}" if d["wrote outside app"] else ""))
    return True


def launch(args):
    run = Run(args.run)
    todo = []
    for kept in run.all_tries():
        made = json_of(os.path.join(kept, "setup.json"))
        if is_kept(kept) or (args.arm and made["arm"] not in args.arm) or \
                (args.task and made["task"] not in args.task):
            continue
        if made["model"] == ONE_SHOT:
            say(f"not launched {made['arm']}/{made['task']}/{made['n']}: its model is {ONE_SHOT!r}; small.py launches it")
            continue
        todo.append(kept)
    say(f"launching {len(todo)} tries, at most {args.parallel} at once")
    signal.signal(signal.SIGTERM, stop_all)
    signal.signal(signal.SIGINT, stop_all)
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.parallel) as pool:
        done = list(pool.map(lambda k: launch_one(run, args, k), todo))
    say(f"{sum(done)} kept, {len(done) - sum(done)} did not run")


def fake(args):
    """Play the student by hand: copy the task's reference or plain answer into the box, then keep it."""
    run = Run(args.run)
    played = 0
    for kept in run.all_tries():
        made = json_of(os.path.join(kept, "setup.json"))
        if made["arm"] != args.arm:
            continue
        if is_kept(kept):
            record = json_of(os.path.join(kept, "record.json"))
            if not args.over:
                continue
            if not record.get("played by hand"):
                sys.exit(f"box.py: {kept} holds a student's attempt; fake never writes over one")
        task, box = made["task"], made["box"]
        try:
            make_box(run, made["arm"], task, made["n"], box, made["files"])
        except TextChanged as err:
            sys.exit(f"box.py: nothing played for {kept}: {err}")
        where = answer_file(run.set, task)
        if where:
            want = json_of(task_file(run.set, task, "expected.json"))
            if args.with_ == "plain":
                want = turned_round(want)
            os.makedirs(os.path.dirname(os.path.join(box, "app", where)), exist_ok=True)
            write_text(os.path.join(box, "app", where), json.dumps(want))
        else:
            source = task_file(run.set, task, args.with_ + ".ts")
            if not os.path.exists(source):
                continue
            target = os.path.join(box, "app", text_of(task_file(run.set, task, "file.txt")).strip())
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copy(source, target)
        record = {"played by hand": args.with_, "model": "nobody: played by hand", "spoiled": False,
                  "detectors": {"read outside the box": [], "named a path outside the box": [],
                                "wrote outside app": []},
                  "tokens": {"input": 0, "cache write": 0, "cache read": 0, "output": 0, "first request": 0},
                  "cost in dollars, as the stream reports it": 0, "seconds": 0, "turns": 0}
        fault = keep_try(run, kept, [], record, f"played by hand with the {args.with_} answer")
        for name in ("grade.json", "grade.txt"):
            if os.path.exists(os.path.join(kept, name)):
                os.remove(os.path.join(kept, name))
        if fault:
            sys.exit(f"box.py: nothing kept for {kept}: {fault}")
        played += 1
    print(f"{played} tries of {args.arm} played by hand with the {args.with_} answer; "
          "they are never counted as a subject's")


def forget(args):
    """Remove the kept results of some attempts, keep their request and setup, and make their boxes again.
    setup.json lists each time; the next launch of the attempt counts as a relaunch."""
    run = Run(args.run)
    gone = 0
    for kept in run.all_tries():
        made = json_of(os.path.join(kept, "setup.json"))
        if made["arm"] != args.arm or (args.task and made["task"] not in args.task) or \
                (args.n and made["n"] not in args.n):
            continue
        try:
            make_box(run, made["arm"], made["task"], made["n"], made["box"], made["files"])
        except TextChanged as err:
            sys.exit(f"box.py: {kept} not forgotten: {err}")
        was_kept = is_kept(kept)
        for name in ("app",) + KEPT_FILES:
            target = os.path.join(kept, name)
            if os.path.isdir(target):
                shutil.rmtree(target)
            elif os.path.exists(target):
                os.remove(target)
        if was_kept and made.get("launches", 0):
            made.setdefault("forgotten", []).append(time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))
            write_json(os.path.join(kept, "setup.json"), made)
        gone += 1
    print(f"{gone} tries forgotten; launch will run them again")


# ------------------------------------------------------------------------------------------------- grade

def turned_round(want):
    """A wrong answer of the right shape: each true or false turned round, each number doubled and moved by one
    (so that it is outside what the rule for numbers lets through), and each word
    swapped for "resolves" (or "rejects" for "resolves")."""
    def wrong(v):
        if isinstance(v, bool):
            return not v
        if isinstance(v, (int, float)):
            return 2 * v + 1
        return "rejects" if v == "resolves" else "resolves"
    return {k: wrong(v) for k, v in want.items()}


def same(got, want):
    """reader.py's rule, and a rule for numbers that was fixed on 2026-11-15, before any attempt with a number in
    its answer: a number is right when it is within 0.015 of the expected one, or within one part in a
    thousand of it, whichever is wider. The asks say "to two decimals". A number is also taken when it is
    written as a string ("4000" for 4000). An answer of the wrong kind is wrong, and never stops the grader."""
    if isinstance(want, bool):
        if isinstance(got, str):
            got = {"true": True, "false": False}.get(got.strip().lower(), got)
        return got is want
    if isinstance(want, (int, float)):
        if isinstance(got, str):
            try:
                got = float(got.strip())
            except ValueError:
                return False
        if not isinstance(got, (int, float)) or isinstance(got, bool) or math.isnan(got):
            return False
        return abs(got - want) <= max(0.015, 0.001 * abs(want))
    if isinstance(want, str):
        if not isinstance(got, str):
            return False
        got = got.strip().lower()
        return got == want or (len(got) > 5 and got[:6] == want[:6])  # "resolved" for "resolves"
    return got == want


def grade_one(set_dir, kept, task, pristine, modules, window, write=True):
    """The reader test's grader, with the set's paths and a stand-in `window` when asked."""
    where = answer_file(set_dir, task)
    if where:
        want = json_of(task_file(set_dir, task, "expected.json"))
        path = os.path.join(kept, "app", where)
        try:
            got = json_of(path)
            each = {k: same(got.get(k), v) for k, v in want.items()} if isinstance(got, dict) else {}
            said = json.dumps(got)
        except OSError as err:
            each, said = {}, f"no answer: app/{where}: {err.strerror}"
        except ValueError as err:
            each, said = {}, f"no answer that parses: {err}"
        result = {"passed": bool(each) and all(each.values()) and len(each) == len(want), "each": each, "answer": said}
        text = f"answer: {said}\nexpected: {json.dumps(want)}\n"
    else:
        with tempfile.TemporaryDirectory(prefix="grade-") as tmp:
            os.symlink(pristine, os.path.join(tmp, "babylon-lite"))
            os.symlink(modules, os.path.join(tmp, "node_modules"))
            app = os.path.join(tmp, "app")
            source = os.path.join(kept, "app")
            shutil.copytree(source if os.path.isdir(source) else os.path.join(set_dir, "app"), app, symlinks=True)
            # The subject's own tests and config are not run: the app's config is put back as it was handed over.
            for name in ("tsconfig.json", "package.json"):
                shutil.copy(os.path.join(set_dir, "app", name), os.path.join(app, name))
            config = text_of(os.path.join(set_dir, "checks", "vitest.config.ts"))
            if window == "stub":
                line = 'include: ["checks/**/*.test.ts"],'
                assert line in config, "the set's vitest config has no include line to set the stand-in beside"
                config = config.replace(line, line + '\n        setupFiles: ["./checks/window-stub.ts"],')
            write_text(os.path.join(app, "vitest.config.ts"), config)
            shutil.rmtree(os.path.join(app, "checks"), ignore_errors=True)
            os.makedirs(os.path.join(app, "checks"))
            shutil.copy(os.path.join(set_dir, "checks", "helpers.ts"), os.path.join(app, "checks", "helpers.ts"))
            # A set may keep more helpers beside helpers.ts, such as the scene set's scene-helpers-s.ts.
            for name in sorted(os.listdir(os.path.join(set_dir, "checks"))):
                if name != "helpers.ts" and "helpers" in name and name.endswith(".ts"):
                    shutil.copy(os.path.join(set_dir, "checks", name), os.path.join(app, "checks", name))
            if window == "stub":
                shutil.copy(os.path.join(set_dir, "checks", "window-stub.ts"), os.path.join(app, "checks"))
            shutil.copy(task_file(set_dir, task, "check.test.ts"), os.path.join(app, "checks", task + ".test.ts"))
            if os.path.lexists(os.path.join(app, "node_modules")):
                os.remove(os.path.join(app, "node_modules"))
            os.symlink("../node_modules", os.path.join(app, "node_modules"))
            out = os.path.join(tmp, "out.json")
            env = dict(os.environ, VITE_CONFIG_NATIVE_IGNORE_WARNING="true", CI="")
            # No module cache on disk: every grade runs in a new directory, so the cache never hits and only
            # grows. On 2026-11-15 it filled the disk with 22 GB in the middle of two runs.
            ran = subprocess.run(["npx", "vitest", "run", f"checks/{task}.test.ts", "--reporter=default",
                                  "--reporter=json", f"--outputFile.json={out}", "--fsModuleCache=false"],
                                 cwd=app, env=env, capture_output=True, text=True, timeout=600, check=False)
            def placed(words):
                """The machine's own paths taken out: a failing check prints the library's files by path."""
                for path, word in ((tmp, "GRADE"), (os.path.realpath(pristine), "PRISTINE"), (pristine, "PRISTINE"),
                                   (os.path.realpath(modules), "RUNNER"), (modules, "RUNNER")):
                    words = words.replace(path, word)
                for path, word in ((pristine, "PRISTINE"), (modules, "RUNNER")):  # and written from elsewhere: ../../x
                    tail = "/".join(path.rstrip("/").split("/")[-3:])
                    words = re.sub(r"[^\s\"'(]*" + re.escape(tail), word, words)
                return words
            text = placed(ran.stdout + ran.stderr)
            try:
                report = json_of(out)
                cases = {a["fullName"]: a["status"] for f in report.get("testResults", [])
                         for a in f.get("assertionResults", [])}
                whole = [f.get("message") for f in report.get("testResults", []) if f.get("status") == "failed"
                         and not f.get("assertionResults")]
            except (OSError, ValueError):
                cases, whole = {}, ["the runner wrote no report"]
            result = {"passed": bool(cases) and all(v == "passed" for v in cases.values()) and not any(whole),
                      "each": cases, "could not load": [placed(w)[:600] for w in whole if w]}
    result["window"] = window
    if write:
        found = [f"{name} holds {', '.join(f)}" for name, f in (
            ("grade.txt", private_in(text)), ("grade.json", private_in(json.dumps(result)))) if f]
        if found:
            raise PrivacyStop("; ".join(found))
        write_text(os.path.join(kept, "grade.txt"), text)
        write_json(os.path.join(kept, "grade.json"), result)
    return result, text


class PrivacyStop(Exception):
    pass


def grade(args):
    run = Run(args.run)
    pristine, modules = option(args, "pristine"), runner_modules(args)
    counted, stopped = [0, 0], []
    todo = [kept for kept in run.all_tries()
            if is_kept(kept) and (args.again or not os.path.exists(os.path.join(kept, "grade.json")))]

    def one(kept):
        made = json_of(os.path.join(kept, "setup.json"))
        try:
            result, _ = grade_one(run.set, kept, made["task"], pristine, modules, run.window)
        except PrivacyStop as err:
            return kept, None, str(err)
        return kept, result, None

    # Each try is graded on its own, in its own temporary directory, so several can be graded at once.
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.parallel)) as pool:
        for kept, result, stop in pool.map(one, todo):
            if stop:
                stopped.append(os.path.relpath(kept, run.tries))
                print("NOT KEPT", stopped[-1], f"privacy: {stop}; no grade written")
                continue
            counted[result["passed"]] += 1
            print("passed" if result["passed"] else "FAILED", os.path.relpath(kept, run.tries),
                  "" if result["passed"] else json.dumps(result["each"])[:160])
    print(f"graded {sum(counted)}: {counted[1]} passed, {counted[0]} failed"
          + (f"; {len(stopped)} not graded, stopped by the privacy check" if stopped else ""))
    if stopped:
        sys.exit(1)


def check_tasks(args):
    """Grade each task's reference answer, which must pass, and its plain answer, which must fail.

    A code task may also hold hollow answers, `hollow.ts` or `hollow-<name>.ts`: answers that do not do on the
    real library what the ask asks, in a way a referee might miss. Each must fail, at an assertion. Added
    2026-11-18, after discs/babylon-lite/camera/1.39/drills/camera/audit found that every camera code task's referee passed one.

    A set whose checks/vitest.config.ts aliases @babylonjs/lite also grades one answer that imports a path under
    the package, which must not load: see `sub_path_fails`. Added 2026-12-14, for issue #15."""
    set_dir = os.path.abspath(args.set)
    pristine, modules = option(args, "pristine"), runner_modules(args)
    bad = 0
    for task in set_tasks(set_dir):
        where = answer_file(set_dir, task)
        kinds = [("reference", True), ("plain", False)]
        if os.path.exists(task_file(set_dir, task, "other.ts")):
            kinds.append(("other", True))
        if not where:
            kinds += [(os.path.basename(h)[:-3], False)
                      for h in sorted(glob.glob(task_file(set_dir, task, "hollow*.ts")))]
        for label, must in kinds:
            with tempfile.TemporaryDirectory(prefix="task-") as kept:
                if where:
                    want = json_of(task_file(set_dir, task, "expected.json"))
                    want = turned_round(want) if label == "plain" else want
                    os.makedirs(os.path.dirname(os.path.join(kept, "app", where)))
                    write_text(os.path.join(kept, "app", where), json.dumps(want))
                else:
                    if not os.path.exists(task_file(set_dir, task, label + ".ts")):
                        print("WRONG", task, label, "is missing")
                        bad += 1
                        continue
                    shutil.copytree(os.path.join(set_dir, "app"), os.path.join(kept, "app"))
                    target = os.path.join(kept, "app", text_of(task_file(set_dir, task, "file.txt")).strip())
                    os.makedirs(os.path.dirname(target), exist_ok=True)
                    shutil.copy(task_file(set_dir, task, label + ".ts"), target)
                result, _ = grade_one(set_dir, kept, task, pristine, modules, args.window, write=False)
                # A plain code answer must fail at an assertion, not because it would not load.
                failing = label == "plain" or label.startswith("hollow")
                ok = result["passed"] is must and not (failing and not where and result.get("could not load"))
                bad += not ok
                print("ok   " if ok else "WRONG", task, label, "passed" if result["passed"] else "failed",
                      "" if result["passed"] else json.dumps(result["each"])[:140],
                      (result.get("could not load") or [""])[0][:120])
    if "@babylonjs" in text_of(os.path.join(set_dir, "checks", "vitest.config.ts")):
        bad += not sub_path_fails(set_dir, pristine, modules, args.window)
    else:
        print("skip  sub-path: the set's checks/vitest.config.ts does not alias @babylonjs/lite")
    print(f"window: {args.window}; {'all as they must be' if not bad else str(bad) + ' WRONG'}")
    sys.exit(1 if bad else 0)


SUB_PATH = "@babylonjs/lite/index.js"


def sub_path_fails(set_dir, pristine, modules, window):
    """The package exports only its root, ".", so an app that installs it cannot import a path under it. The
    grader must refuse such an import too, by name. This takes the first code kata whose reference answer imports a
    value from "@babylonjs/lite", points each of those imports at SUB_PATH, and requires that the answer does not load
    and that the error names SUB_PATH. Were the grader's alias to send a path under the package into the source,
    the answer would load and pass. Added 2026-12-14 by Claude Opus 5.5, for issue #15."""
    root = re.compile(r"""(from\s+)(["'])@babylonjs/lite\2""")
    value = re.compile(r"""^import\s+(?!type\b)[^;]*?\bfrom\s+(["'])@babylonjs/lite\1""", re.M)
    for task in set_tasks(set_dir):
        reference = task_file(set_dir, task, "reference.ts")
        # A value must be imported: `import type` is erased before the answer runs, and loads nothing.
        if answer_file(set_dir, task) or not os.path.exists(reference) or not value.search(text_of(reference)):
            continue
        with tempfile.TemporaryDirectory(prefix="task-") as kept:
            shutil.copytree(os.path.join(set_dir, "app"), os.path.join(kept, "app"))
            target = os.path.join(kept, "app", text_of(task_file(set_dir, task, "file.txt")).strip())
            os.makedirs(os.path.dirname(target), exist_ok=True)
            write_text(target, root.sub(lambda m: f"{m.group(1)}{m.group(2)}{SUB_PATH}{m.group(2)}",
                                        text_of(reference)))
            result, _ = grade_one(set_dir, kept, task, pristine, modules, window, write=False)
        said = " ".join(result.get("could not load") or [])
        ok = not result["passed"] and SUB_PATH in said
        print("ok   " if ok else "WRONG", task, "sub-path", "passed" if result["passed"] else "failed",
              said[:160] if said else json.dumps(result["each"])[:140])
        return ok
    print("WRONG the set has no code kata whose reference answer imports a value from \"@babylonjs/lite\"")
    return False


# ------------------------------------------------------------------------------------------------- tally

def kept_tries(run, with_spoiled=False, cut=None):
    """(stance -> task -> [attempt], spoiled, played by hand) for every kept and graded attempt.

    An attempt that small.py marked as cut off by its length limit is not an answer, and it is left out always,
    even with with_spoiled. When `cut` is a list, each such attempt is added to it, with its stance and task."""
    got, spoiled, by_hand = {}, [], []
    listed = set(run.tasks())
    for path in sorted(glob.glob(os.path.join(run.tries, "*", "*", "*", "grade.json"))):
        kept = os.path.dirname(path)
        arm, task, n = kept.split(os.sep)[-3:]
        if task not in listed:
            continue  # run.json no longer lists the task
        record = json_of(os.path.join(kept, "record.json"))
        result = json_of(path)
        if record.get("played by hand"):
            by_hand.append((arm, task, int(n), result["passed"], record["played by hand"]))
            continue
        if record.get("spoiled"):
            spoiled.append((arm, task, int(n)))
            if not with_spoiled:
                continue
        whose = os.path.join(kept, "whose.txt")
        tokens = record.get("tokens") or {}
        if record.get("cut off by its length limit"):
            into = cut if cut is not None else []
        else:
            into = got.setdefault(arm, {}).setdefault(task, [])
        into.append({
            "arm": arm, "task": task, "n": int(n), "passed": result["passed"], "each": result.get("each") or {},
            "out": tokens.get("output", record.get("output tokens", 0)),
            "cost": record.get("cost in dollars, as the stream reports it") or 0,
            "estimated": bool(tokens.get("estimated")), "cut off": bool(record.get("cut off by its length limit")),
            "closing tag only": bool(record.get("only a closing tag")),
            "inside reasoning": bool(record.get("ended inside its reasoning")
                                     or record.get("nothing outside its reasoning")),
            "again after cut": len(json_of(os.path.join(kept, "setup.json")).get("cut off, launched again", []))
            if os.path.exists(os.path.join(kept, "setup.json")) else 0,
            "whose": text_of(whose).split("\n")[0].strip() if os.path.exists(whose) else None})
    return got, spoiled, by_hand


def tally(args):
    run = Run(args.run)
    cut = []
    got, spoiled, by_hand = kept_tries(run, cut=cut)
    names = run.tasks()
    arms = [a for a in run.arms if a in got] + sorted(a for a in got if a not in run.arms)
    waiting, failed = {}, {}
    for kept in run.all_tries():
        made = json_of(os.path.join(kept, "setup.json"))
        if made["task"] not in names:
            continue
        if is_kept(kept) and not os.path.exists(os.path.join(kept, "grade.json")):
            waiting.setdefault(made["arm"], {}).setdefault("not graded", 0)
            waiting[made["arm"]]["not graded"] += 1
        if not is_kept(kept):
            key = "not run" if made["did not run"] else \
                "did not fit" if os.path.exists(os.path.join(kept, DID_NOT_FIT)) else "not launched"
            waiting.setdefault(made["arm"], {}).setdefault(key, 0)
            waiting[made["arm"]][key] += 1
            if made["did not run"]:
                failed[os.path.relpath(kept, run.tries)] = made["did not run"][-1]["reason"]
    if cut:
        print(f"passed of tries, by task and arm (spoiled tries, tries played by hand, and {len(cut)} tries cut off "
              "by their length limit left out of the passes and of their count; each is listed below among the failures, "
              "as too long)")
    elif arms:
        print("passed of tries, by task and arm (spoiled tries and tries played by hand left out)")
    if arms:
        print("task  " + "".join(f"{a[:11]:>12s}" for a in arms))

        def cell(ts):
            return f"{sum(t['passed'] for t in ts)} of {len(ts)}" if ts else "-"
        for task in names:
            print(f"{task:5s} " + "".join(f"{cell(got[a].get(task, [])):>12s}" for a in arms))
        print("all   " + "".join(f"{cell([t for ts in got[a].values() for t in ts]):>12s}" for a in arms))
    for arm in list(run.arms) + sorted((set(arms) | set(waiting) | {a for a, *_ in spoiled}
                                        | {t["arm"] for t in cut}) - set(run.arms)):
        tries = [t for ts in got.get(arm, {}).values() for t in ts]
        spent = tries + [t for t in cut if t["arm"] == arm]  # a try cut off spent its tokens all the same
        w = waiting.get(arm, {})
        print(f"{arm}: kept {len(tries)}, not run {w.get('not run', 0)}, not launched {w.get('not launched', 0)}, "
              f"not graded {w.get('not graded', 0)}, spoiled {sum(1 for s in spoiled if s[0] == arm)}"
              + (f", did not fit {w['did not fit']}" if w.get("did not fit") else "")
              + (f", cut off {sum(t['cut off'] for t in spent)}" if any(t["cut off"] for t in spent) else "")
              + (f", launched again after a cut-off {sum(1 for t in spent if t['again after cut'])}"
                 if any(t["again after cut"] for t in spent) else "")
              + (f", ended with nothing outside its reasoning {sum(t['inside reasoning'] for t in spent)}"
                 if any(t["inside reasoning"] for t in spent) else "")
              + (f", a closing reasoning tag with no opening one {sum(t['closing tag only'] for t in spent)}"
                 if any(t["closing tag only"] for t in spent) else "") + "; "
              f"output tokens {sum(t['out'] or 0 for t in spent):,}"
              + (f" (an estimate, bytes / 3.5, for {sum(t['estimated'] for t in spent)} of {len(spent)})"
                 if any(t["estimated"] for t in spent) else "")
              + f"; cost ${sum(t['cost'] for t in spent):.4f}")
    for where, why in sorted(failed.items()):
        print(f"  did not run {where}: {why}")
    if by_hand:
        hands = {}
        for arm, _, _, passed, how in by_hand:
            hands.setdefault((arm, how), [0, 0])[passed] += 1
        print("played by hand, never counted: " + "; ".join(
            f"{a} with the {h} answer {v[1]} of {sum(v)} passed" for (a, h), v in sorted(hands.items())))
    print(f"failures, sorted by whose.txt; an attempt cut off is among them, sorted \"{TOO_LONG}\"")
    unsorted, wrong = 0, []
    for arm in arms + sorted({t["arm"] for t in cut} - set(arms)):
        sorts = {}
        failed = [(t, False) for ts in got.get(arm, {}).values() for t in ts if not t["passed"]]
        failed += [(t, True) for t in cut if t["arm"] == arm]
        for t, was_cut in failed:
            word = (t["whose"] or "not sorted yet").split(":")[0]
            if word != "not sorted yet" and (word == TOO_LONG) != was_cut:
                wrong.append(f"{arm}/{t['task']}/{t['n']}: " + (f"cut off, and sorted {word!r}" if was_cut
                                                                 else f"not cut off, and sorted {TOO_LONG!r}"))
            sorts[word] = sorts.get(word, 0) + 1
        unsorted += sorts.get("not sorted yet", 0)
        print(f"  {arm:20s} {sum(sorts.values()):3d}: " + "; ".join(f"{k} {v}" for k, v in sorted(sorts.items())))
    for line in wrong:
        print(f"  {line}")
    if args.strict and unsorted:
        sys.exit("a failure is not sorted")
    if args.strict and wrong:
        sys.exit(f"an attempt cut off must be sorted {TOO_LONG!r}, and only such an attempt may be; {len(wrong)} attempts break this")


# ----------------------------------------------------------------------------------------------- compare
# The reader test's rule, as reader.py has it. `matters` is its quarter; 0.25 gives the same answers.
# Since 2026-12-06 the rule is in rule.py, which stands alone (#7). The three names below stay here, since the
# runs' own scripts ask for them as `box.passes_rule`, `box.interval` and `box.DRAWS`, and some set `box.DRAWS`.

DRAWS = rule.DRAWS
interval = rule.interval


def passes_rule(first, second, rng, matters=0.25):
    """first, second: task -> list of True/False. The tasks both hold are the units."""
    return rule.passes_rule(first, second, rng, matters, DRAWS)


def compare(args):
    run = Run(args.run)
    cut = []
    got, spoiled, _ = kept_tries(run, args.with_spoiled, cut)
    for t in cut:  # a try cut off is too long: a failure of its task (AGENTS.md, rule 6; changed 2026-11-18)
        got.setdefault(t["arm"], {}).setdefault(t["task"], []).append(dict(t, passed=False))
    print(f"spoiled tries: {len(spoiled)}" + (", counted" if args.with_spoiled else ", left out")
          + (f"; tries cut off by their length limit: {len(cut)}, each counted as a failure of its task" if cut else "")
          + "\n")
    rng = random.Random(20261115)

    def one(x, y):
        first = {t: [r["passed"] for r in rs] for t, rs in got[x].items()}
        second = {t: [r["passed"] for r in rs] for t, rs in got[y].items()}
        mean, low, high, answer, up, down = passes_rule(first, second, rng, run.matters)
        print(f"  {x:10s} against {y:10s} {mean:+.2f} ({low:+.2f} to {high:+.2f}); tasks where the first passed "
              f"more {up}, less {down}: {answer}")

    if run.cfg.get("twice"):
        print("One stance twice. If the rule tells the two rounds apart, nothing it says below counts.")
        x, y = run.cfg["twice"]
        if x in got and y in got:
            one(x, y)
    print("\nPassing: the mean over tasks of (share of attempts passed by the first) less (by the second).")
    for x, y in run.cfg.get("pairs", []):
        if x in got and y in got:
            one(x, y)
        else:
            print(f"  {x:10s} against {y:10s} not both kept and graded")


def simulate(args):
    """Ask the rule for its answer on made-up students whose pass rates are chosen."""
    run = Run(args.run)
    global DRAWS
    DRAWS = 1000
    tries = max([int(a.get("tries", 1)) for a in run.arms.values()] or [3])
    rule.made_up(len(run.tasks()), tries, run.matters, random.Random(1), DRAWS)


# ----------------------------------------------------------------------------------------------- answers

def strip_comments(text, name):
    if not name.endswith((".ts", ".js", ".tsx", ".jsx", ".mts", ".cts")):
        return text
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.DOTALL)
    text = re.sub(r"(?m)(^|[^:\"'])//.*$", r"\1", text)
    return "\n".join(line for line in text.splitlines() if line.strip())


def answers(args):
    run = Run(args.run)
    start = os.path.join(run.set, "app")
    for kept in run.all_tries():
        made = json_of(os.path.join(kept, "setup.json"))
        if made["task"] != args.task or (args.arm and made["arm"] not in args.arm) or not is_kept(kept):
            continue
        result = json_of(os.path.join(kept, "grade.json")) if os.path.exists(
            os.path.join(kept, "grade.json")) else None
        verdict = "not graded" if result is None else "passed" if result["passed"] else "FAILED"
        if json_of(os.path.join(kept, "record.json")).get("cut off by its length limit"):
            verdict += ", but cut off by its length limit: not an answer, and not counted"
        print(f"=== {made['arm']} n={made['n']}: {verdict}")
        print("last words: " + text_of(os.path.join(kept, "report.txt")).strip())
        app = os.path.join(kept, "app")
        for folder, _, files in os.walk(app):
            for name in sorted(files):
                path = os.path.join(folder, name)
                rel = os.path.relpath(path, app)
                before = os.path.join(start, rel)
                if os.path.exists(before) and bytes_of(before) == bytes_of(path):
                    continue
                lines = strip_comments(text_of(path), name).splitlines()
                print(f"--- {rel} ({'changed' if os.path.exists(before) else 'new'}, {len(lines)} lines"
                      + (", first 120" if len(lines) > 120 else "") + ")")
                print("\n".join(lines[:120]))
        if result is not None and not result["passed"]:
            tail = text_of(os.path.join(kept, "grade.txt")).rstrip().splitlines()[-25:]
            print("--- the check's last 25 lines")
            print("\n".join(tail))


# ---------------------------------------------------------------------------------- check-setups, selfcheck
# Added 2026-12-07 by Claude Opus 5.5.

def setup_faults(root, start=EXPORTS_CHECKED_FROM):
    """(faults, held), with no library and no text. Each attempt under root's runs/ that was set up at or after
    `start`, and handed a declarations text, must hold "exports checked" for that text in its setup.json. And
    the run.json's "not exported" names for it must give the "names sha256" that setup found. A run.json with no
    "arms" mapping is no box bout, and is passed over. `held` counts the hand-outs held so."""
    faults, held = [], 0
    for config in sorted(glob.glob(os.path.join(root, "runs", "**", "run.json"), recursive=True)):
        try:
            cfg = json_of(config)
        except (OSError, ValueError) as err:
            faults.append(f"{os.path.relpath(config, root)}: cannot be read: {err}")
            continue
        if not isinstance(cfg, dict) or not isinstance(cfg.get("arms"), dict):
            continue
        texts = cfg.get("texts") if isinstance(cfg.get("texts"), dict) else {}
        for path in sorted(glob.glob(os.path.join(os.path.dirname(config), "tries", "*", "*", "*", "setup.json"))):
            at = os.path.relpath(path, root)
            try:
                made = json_of(path)
            except (OSError, ValueError) as err:
                faults.append(f"{at}: cannot be read: {err}")
                continue
            if not isinstance(made, dict) or not isinstance(made.get("set up"), str):
                faults.append(f"{at}: it gives no time it was set up")
                continue
            if made["set up"] < start:
                continue
            checked, files = made.get("exports checked") or {}, made.get("files") or []
            if not isinstance(checked, dict) or not all(isinstance(v, dict) for v in checked.values()) \
                    or not isinstance(files, list) or not all(isinstance(f, dict) for f in files):
                faults.append(f"{at}: cannot be read: its \"files\" is not a list of objects, or its \"exports "
                              f"checked\" is not an object of objects")
                continue
            for handed in files:
                name = handed.get("text")
                if name is not None and not isinstance(name, str):
                    faults.append(f"{at}: cannot be read: a file it was handed names its text by a "
                                  f"{type(name).__name__}, not a string")
                    continue
                if not is_declarations(texts, handed.get("in app as", ""), name):
                    continue
                held += 1
                found = checked.get(name)
                if found is None:
                    faults.append(f"{at}: it was handed {name}, a declarations text, and its setup.json holds no "
                                  f"\"exports checked\" for it. Was it set up by a box.py without the export check?")
                    continue
                entry = texts.get(name) if isinstance(name, str) else None
                said = entry.get("not exported") if isinstance(entry, dict) else None
                named = said.get("names") if isinstance(said, dict) else None
                if names_sum(named if isinstance(named, list) else []) != found.get("names sha256"):
                    faults.append(f"{at}: setup found {found.get('not exported')} values in {name} that src/index.ts "
                                  f"does not export, and run.json's \"not exported\" for it is not that list: it names "
                                  f"{len(named) if isinstance(named, list) else 'none'}. Was run.json changed after "
                                  f"setup?")
    return faults, held


def uncounted_faults(root):
    """Each box bout's kept attempts must be at katas that its run.json counts. A bout that names no katas counts
    the set's katas less those with a newer version (`superseded`). So a new version of a kata would leave out
    of such a bout's tally the attempts it kept at the old one. A fault names the bout and the katas left out.
    Added 2026-12-15 by Claude Opus 5.5, after a review of the rule in design/discs.md."""
    faults = []
    for config in sorted(glob.glob(os.path.join(root, "runs", "**", "run.json"), recursive=True)):
        try:
            cfg = json_of(config)
        except (OSError, ValueError):
            continue  # setup_faults says so
        if not isinstance(cfg, dict) or not isinstance(cfg.get("arms"), dict):
            continue
        bout = os.path.dirname(config)
        kept = sorted({os.path.basename(os.path.dirname(os.path.dirname(p)))
                       for p in glob.glob(os.path.join(bout, "tries", "*", "*", "*", "setup.json"))})
        if not kept:
            continue
        named = cfg.get("tasks")
        at = os.path.relpath(bout, root)
        if named:  # as Run.tasks(): an empty list names no katas
            if not isinstance(named, list) or not all(isinstance(t, str) for t in named):
                faults.append(f"{at}: cannot be read: its \"tasks\" is not a list of strings")
                continue
            counted, why = set(named), "its run.json names its katas and leaves them out"
        elif isinstance(cfg.get("set"), str):
            set_dir = os.path.normpath(os.path.join(bout, cfg["set"]))
            if not os.path.isdir(os.path.join(set_dir, "tasks")):
                faults.append(f"{at}: its set {cfg['set']} has no tasks directory")
                continue
            have = set_tasks(set_dir)
            counted = set(have) - superseded(have)
            why = ("its run.json names no katas, so it leaves out each kata with a newer version, or one the set "
                   "no longer has: name the bout's katas under \"tasks\" in its run.json")
        else:
            continue
        left = [t for t in kept if t not in counted]
        if left:
            faults.append(f"{at}: it kept attempts at {left}, and {why}.")
    return faults


def check_setups(_args=None):
    faults, held = setup_faults(REPO)
    print(f"{held} hand-outs of a declarations text, in tries set up at or after {EXPORTS_CHECKED_FROM}, held to "
          f"what setup found. Faults: {len(faults)}")
    left = uncounted_faults(REPO)
    print(f"Bouts whose kept attempts their run.json does not count: {len(left)}")
    faults += left
    for fault in faults:
        print("  " + fault)
    sys.exit(1 if faults else 0)


# The made-up package: its src/index.ts exports the values a, b and d (d is c renamed), and the type T.
INDEX = 'export { a, b } from "./x.js";\nexport { c as d } from "./y.js";\nexport type { T } from "./x.js";\n'
FAULTY = ("export declare function a(): void;\nexport declare function hidden(): void;\n"
          "export declare class c {}\nexport interface T { x: number }\nexport type U = number;\nexport {};\n")
CLEAN_TEXT = ("export declare function a(): void;\nexport declare const b: number;\n"
              "export declare function d(): void;\nexport interface T { x: number }\n"
              "export declare type V = string;\ndeclare const brand: unique symbol;\ntype W = number;\n"
              "export { type W };\nexport {};\n")
COUNTED = "Each try that dies on such a name is counted apart, by arm."
NOTE = "## Rules\n\nEach try that dies on such a\nname is counted apart, by arm.\n"
NAMED = {"names": ["c", "hidden"], "counted": COUNTED}
# Each: what it tries, the text, its "not exported", the index (None: INDEX), the run's README.md, the name it is
# handed under (None: lib-api.d.ts), how many faults the gate must give, and words each fault must hold.
EXPORT_CASES = [
    ("a value the package does not export, not named: refused", FAULTY, None, None, NOTE, None, 1,
     '["c", "hidden"]'),
    ("named in part: refused", FAULTY, {"names": ["hidden"], "counted": COUNTED}, None, NOTE, None, 1, "names 1"),
    ("named exactly, with no counted sentence: refused", FAULTY, {"names": ["hidden", "c"]}, None, NOTE, None, 1,
     "missing"),
    ("named exactly, the counted sentence not in the note: refused", FAULTY, NAMED, None, "nothing here", None, 1,
     "in neither"),
    ("named exactly, the counted sentence in the note, wrapped: passes", FAULTY, NAMED, None, NOTE, None, 0, ""),
    ("only exported values, types, a local declare, and a type in an export list: passes", CLEAN_TEXT, None, None,
     NOTE, None, 0, ""),
    ("a clean text that still names some: refused", CLEAN_TEXT, NAMED, None, NOTE, None, 1, "Take the key out"),
    ("an index that holds export *: refused", CLEAN_TEXT, None, 'export * from "./x.js";\n', NOTE, None, 1,
     "cannot read"),
    ("a text that holds export default: refused", CLEAN_TEXT + "export default function z(): void;\n", None, None,
     NOTE, None, 1, "cannot read"),
    ("comments and line breaks in the index's lists hide no name: passes", CLEAN_TEXT, None,
     'export {\n  a, // the first\n  b,\n} from "./x.js";\nexport { /* renamed */ c as d } from "./y.js";\n', NOTE,
     None, 0, ""),
    ("one statement, two constants, the second not exported: refused",
     "export declare const a = 1, hidden = 2;\nexport {};\n", None, None, NOTE, None, 1, "hidden"),
    ("an indented export outside any block is read: refused",
     "export declare function a(): void;\n    export declare function hidden(): void;\nexport {};\n", None, None,
     NOTE, None, 1,
     "hidden"),
    ("a name offered only by an export list: refused", "declare function hidden(): void;\nexport { hidden };\n", None,
     None, NOTE, None, 1, "hidden"),
    ("commas inside a constant's type: passes",
     "export declare const b: Map<string, (x: number, y: string) => void>, a: { p: 1, q: 2 };\nexport {};\n", None,
     None, NOTE,
     None, 0, ""),
    ("a string that holds a semicolon and braces: passes", 'export declare const b = "a; } {";\nexport {};\n', None,
     None, NOTE,
     None, 0, ""),
    ("a declarations text handed under a .md name, known by its made line: refused", FAULTY, None, None, NOTE,
     "api.md", 1, "hidden"),
    ("a function's body runs into the next export, which is not missed: refused",
     "export function a() { return 1; }\nexport declare function hidden(): void;\n", None, None, NOTE, None, 1,
     "cannot read"),
    ("a last statement with no end: refused", "export declare function a(): void;\nexport declare const hidden: 1",
     None, None, NOTE, None, 1, "cannot read"),
    ("a comparison in a constant's value hides no second name: refused",
     "export declare const a = 1 < 2, hidden = 2;\n", None, None, NOTE, None, 1, "cannot read"),
    ("an export list that offers a name as default: refused",
     "declare function z(): void;\nexport { z as default };\n", None, None, NOTE, None, 1, "cannot read"),
    ("a template literal whose ${} holds a quoted backtick hides no name: refused",
     "export type T = `${'`'}`;\nexport declare function hidden(): void;\nexport type U = `{${string}`;\n", None,
     None, NOTE, None, 1, "cannot read"),
    ("a regex literal that holds a lone backtick hides no name: refused",
     "export declare const b = /`/;\nexport declare function hidden(): void;\nexport declare const a = /`/;\n",
     None, None, NOTE, None, 1, "cannot read"),
    ("a template literal with ${} and braces hides no name: refused",
     "export type U = `{${string}}-${number}`;\nexport declare function hidden(): void;\nexport {};\n", None, None,
     NOTE, None,
     1, "hidden"),
    ("a BOM at the start of the text and of the index: passes", "\ufeff" + CLEAN_TEXT, None, "\ufeff" + INDEX, NOTE,
     None, 0, ""),
    ("named exactly, the counted sentence too short: refused", FAULTY,
     {"names": ["c", "hidden"], "counted": "Counted apart."}, None, "Counted apart.\n", None, 1, "too short"),
    ("a declaration file with no export list, where TypeScript offers an unmarked declaration: refused",
     "export declare function a(): void;\ndeclare function hidden(): void;\n", None, None, NOTE, None, 1,
     "no `export { ... }` statement"),
    ("a line comment that ends at U+2028 hides no name: refused",
     "export declare function a(): void;\n// a note\u2028export declare function hidden(): void;\nexport {};\n",
     None, None, NOTE, None, 1, "hidden"),
    ("an index whose line comment ends at U+2029 opens a block comment, and exports no name in it: refused",
     CLEAN_TEXT + "export declare function hidden(): void;\n", None,
     INDEX + "// a note\u2029/*\nexport { hidden } from \"./h.js\";\n// */\n", NOTE, None, 1, "hidden"),
    # Added 2026-12-10 by Claude Opus 5.5, from the review of the gate's pull request.
    ("a lone CR ends a line comment, which hides no name: refused",
     "export declare function a(): void;\n// a note\rexport declare function hidden(): void;\nexport {};\n",
     None, None, NOTE, None, 1, "hidden"),
    ("a joiner after a name, which is no end of it: refused",
     "export declare function a\u200dhidden(): void;\nexport {};\n", None, None, NOTE, None, 1, "cannot read"),
    ("an escaped letter in a name: refused",
     "export declare function a\\u0062(): void;\nexport {};\n", None, None, NOTE, None, 1, "cannot read"),
    ("comparisons in a constant's value hide no second name: refused",
     "export declare const a = x < y, hidden = y > z;\n", None, None, NOTE, None, 1, "cannot read"),
    ("a block that adds to another module: refused",
     'export declare function a(): void;\ndeclare module "lib" { export function hidden(): void; }\nexport {};\n',
     None, None, NOTE, None, 1, "cannot read"),
    ("an index that exports a name it imports as a type exports no value by it: refused",
     CLEAN_TEXT + "export declare function hidden(): void;\n", None,
     INDEX + 'import type { hidden } from "./h.js";\nexport { hidden };\n', NOTE, None, 1, "hidden"),
    ("an index that exports a name imported with `type` in a list exports no value by it: refused",
     CLEAN_TEXT + "export declare function hidden(): void;\n", None,
     INDEX + 'import { type hidden, e } from "./h.js";\nexport { hidden, e };\n', NOTE, None, 1, "hidden"),
    # Added 2026-12-10 by Claude Opus 5.5, from the second review of the gate's pull request.
    ("a declaration file that imports a name as a type and declares it as a value offers it: refused",
     CLEAN_TEXT + 'import type { T as hidden } from "./x.js";\ndeclare const hidden: number;\nexport { hidden };\n',
     None, None, NOTE, None, 1, '["hidden"]'),
    ("a declaration file whose default import is named `type` offers the value it declares: refused",
     CLEAN_TEXT + 'import type from "./x.js";\ndeclare const from: number;\nexport { from };\n',
     None, None, NOTE, None, 1, '["from"]'),
    ("a block that adds to the global scope, run into the statement before it: refused",
     "export {};\nexport declare function a(): void;\ndeclare const q: number\n"
     "declare global { function hidden(): void; }\ndeclare const r: number;\n",
     None, None, NOTE, None, 1, "cannot read"),
    ("a block that adds to another module, run into the statement before it: refused",
     'export {};\nexport declare function a(): void;\ndeclare const q: number\n'
     'declare module "./m2" { export function hidden(): void; }\ndeclare const r: number;\n',
     None, None, NOTE, None, 1, "cannot read"),
    ("a bracket that closes none, before an export: refused",
     "declare const x: number)\nexport declare function hidden(): void;\ndeclare const y: (number;\nexport {};\n",
     None, None, NOTE, None, 1, "cannot read"),
    ("a merge conflict's markers, which TypeScript reads past: refused",
     "export declare function a(): void;\ndeclare function hidden(): void;\ndeclare const q: number\n"
     "=======\n;export {} /*\n>>>>>>> x */;\n", None, None, NOTE, None, 1, "cannot read"),
    ("a merge conflict's marker after U+2028: refused",
     "export declare function a(): void;\ndeclare function hidden(): void;\ndeclare const q: number\u2028"
     "=======\u2028;export {} /*\u2028>>>>>>> x */;\n", None, None, NOTE, None, 1, "cannot read"),
    ("a merge conflict's marker after U+2029: refused",
     "export declare function a(): void;\ndeclare function hidden(): void;\ndeclare const q: number\u2029"
     "=======\u2029;export {} /*\u2029>>>>>>> x */;\n", None, None, NOTE, None, 1, "cannot read"),
    ("an index whose local constant has a `>` and a `<` after its `=` takes only its first name as a value: refused",
     CLEAN_TEXT + "export declare const Mode: number;\n", None,
     INDEX + 'import type { T as Mode } from "./m.js";\nconst n = 1;\nconst limits = { big: n > 10, Mode: n < 3 };\n'
     "export { Mode };\n",
     NOTE, None, 1, "Mode"),
    ("an index whose destructuring has a `>` and a `<` before its `=` takes no name split off by them: refused",
     CLEAN_TEXT + "export declare const Mode: number;\n", None,
     INDEX + 'import type { T as Mode } from "./m.js";\ndeclare const n: number;\ndeclare const o: Record<string, number>;\n'
     'const { [n > 1 ? "a" : "b"]: x, Mode: y, [n < 2 ? "c" : "d"]: z } = o;\nexport { Mode };\n', NOTE, None, 1, "Mode"),
    ("an index whose constant runs into the next line, with a `>` and a `<` and no `=`, takes no name split off: refused",
     CLEAN_TEXT + "export declare const Mode: number;\n", None,
     INDEX + 'import type { T as Mode } from "./m.js";\ndeclare const n: number;\ndeclare const x: object | undefined\n'
     "x ?? { big: n > 10, Mode: n < 3 };\nexport { Mode };\n", NOTE, None, 1, "Mode"),
    ("an index whose exported variable runs into the next line, with a `>` and a `<`, cannot be read: refused",
     CLEAN_TEXT, None, INDEX + "export let n: number[] | undefined\nn ?? { big: 2 > 1, Mode: 1 < 3 };\n", NOTE, None, 1,
     "cannot read"),
    ("an index that exports, by a list, a name that is both a type and a constant exports a value by it: passes",
     CLEAN_TEXT + "export declare const Mode: number;\n", None,
     INDEX + "const Mode = { a: 1 } as const;\ntype Mode = number;\nexport { Mode };\n", NOTE, None, 0, ""),
    ("an index that exports, by a list, a name that is both an interface and a class exports a value by it: passes",
     CLEAN_TEXT + "export declare class Box {}\n", None,
     INDEX + "interface Box { x: number }\nclass Box {}\nexport { Box };\n", NOTE, None, 0, ""),
    ("an index that exports a local interface by a list exports no value by it: refused",
     CLEAN_TEXT + "export declare function hidden(): void;\n", None,
     INDEX + "interface hidden {}\nexport { hidden };\n", NOTE, None, 1, "hidden"),
    ("an index that exports a local type alias by a list exports no value by it: refused",
     CLEAN_TEXT + "export declare function hidden(): void;\n", None,
     INDEX + "type hidden = number;\nexport { hidden };\n", NOTE, None, 1, "hidden"),
    ("a name twice in run.json's list: refused", FAULTY, {"names": ["c", "hidden", "hidden"], "counted": COUNTED},
     None, NOTE, None, 1, "names 3"),
]


def made_up_run(tmp, text, said=None, index=None, where="lib-api.d.ts", note="", made="by hand", file=None):
    """A made-up pristine, set and run in tmp: the run has one arm, "bare", of one try at task K1, handed the text
    under the name `where`. The text's file is named `file`, or `where` when no file is given. Returns (run,
    pristine)."""
    pristine, set_dir, run_dir = (os.path.join(tmp, d) for d in ("lib", "set", "run"))
    src = os.path.join(pristine, "packages", "babylon-lite", "src")
    for d in (src, os.path.join(set_dir, "app"), os.path.join(set_dir, "tasks", "K1"), run_dir):
        os.makedirs(d, exist_ok=True)
    write_text(os.path.join(src, "index.ts"), INDEX if index is None else index)
    write_text(os.path.join(set_dir, "app", "main.ts"), "export {};\n")
    write_text(os.path.join(set_dir, "tasks", "K1", "ask.md"), "Write the function.\n")
    path = os.path.join(tmp, file or where)
    write_text(path, text)
    entry = {"path": path, "sha256": sha256(path), "made": made}
    if said is not None:
        entry["not exported"] = said
    write_text(os.path.join(run_dir, "README.md"), note)
    write_text(os.path.join(run_dir, "request.md"), "@GUIDE@\n\n@ASK@\n")
    arm = {"model": "haiku", "effort": "low", "files": {where: "bare"}, "guide": "", "tries": 1}
    write_json(os.path.join(run_dir, "run.json"),
               {"set": set_dir, "request": "request.md", "texts": {"bare": entry}, "arms": {"bare": arm}})
    return Run(run_dir), pristine


def selfcheck(_args=None):
    """The export check on made-up texts and packages: the reader, the gate, setup itself, and then
    `check-setups` on made-up trees of runs. It needs no library."""
    done, wrong = [], []

    def must(what, ok, got):
        done.append(what)
        wrong.extend([] if ok else [what])
        print(("ok     " if ok else "FAILED ") + what + ("" if ok else f": {got}"))

    got = sorted(superseded(["AM1", "AM1b", "AM1c", "AM10", "AP2", "AP2x1", "B"]))
    must("a kata with a newer version is superseded, and AM10 or AP2x1 is no newer version", got == ["AM1", "AM1b"], got)

    one = [("bare", "K1", 1)]
    # `text_of` reads with universal newlines, so a lone CR never reaches the reader by a file. Another caller could
    # hand it one.
    got = offered_values("export declare function a(): void;\rdeclare const q: number\r=======\r;export {} /*\r"
                         ">>>>>>> x */;\n", ambient=True)
    must("the reader alone: a merge conflict's marker after a lone CR: refused", got[1] != [], got)
    for what, text, said, index, note, where, faults, words in EXPORT_CASES:
        with tempfile.TemporaryDirectory(prefix="exports-") as tmp:
            run, pristine = made_up_run(tmp, text, said, index, where or "lib-api.d.ts", note,
                                        "box.py declarations --dirs x --no-comments" if where else "by hand")
            got, _ = check_exports(run, pristine, declarations_handed(run, one))
        must(what, len(got) == faults and all(words in g for g in got), got)
    with tempfile.TemporaryDirectory(prefix="exports-") as tmp:
        run, _ = made_up_run(tmp, FAULTY)
        got, _ = check_exports(run, os.path.join(tmp, "nowhere"), declarations_handed(run, one))
        must("no index at the pristine path: refused", len(got) == 1 and "there is no" in got[0], got)
    with tempfile.TemporaryDirectory(prefix="exports-") as tmp:
        run, _ = made_up_run(tmp, "# notes\n", where="notes.md")
        handed = declarations_handed(run, one)
        got, _ = check_exports(run, None, handed)
        must("a run that hands no declarations text needs no library: passes", handed == [] and got == [], got)
    with tempfile.TemporaryDirectory(prefix="exports-") as tmp:
        run, pristine = made_up_run(tmp, FAULTY, where="api.txt", note=NOTE, file="api.d.ts")
        got, _ = check_exports(run, pristine, declarations_handed(run, one))
        must("a declarations text handed under a .txt name, known by its path: refused",
             len(got) == 1 and "hidden" in got[0], got)

    # setup itself: it refuses before it makes a box, it checks only the tries it is about to set up, and it writes
    # what it found into setup.json. A made-up run lies in the temporary directory, whose path can hold the value of
    # an account variable; setup's privacy check would stop it then. So setup is run with those variables out of
    # the environment.
    def set_up(run, pristine, boxes):
        quiet = io.StringIO()
        away = {name: os.environ.pop(name) for name in SECRETS if name in os.environ}
        try:
            with contextlib.redirect_stdout(quiet):
                setup(argparse.Namespace(run=run.dir, boxes=boxes, pristine=pristine))
        except SystemExit as stop:
            return str(stop.code)
        finally:
            os.environ.update(away)
        return quiet.getvalue()

    with tempfile.TemporaryDirectory(prefix="exports-") as tmp:
        run, pristine = made_up_run(tmp, FAULTY, note=NOTE)
        said = set_up(run, pristine, os.path.join(tmp, "boxes"))
        must("setup of a faulty text: refused, and nothing written", "nothing was set up" in said
             and not os.path.exists(os.path.join(tmp, "boxes")) and not os.path.exists(run.tries), said)
        os.makedirs(run.try_dir("bare", "K1", 1))
        write_json(os.path.join(run.try_dir("bare", "K1", 1), "setup.json"), {"set up": "2026-12-06T22:37:38Z"})
        said = set_up(run, pristine, os.path.join(tmp, "boxes"))
        must("setup again of a run whose tries are all set up: not refused", said.startswith("0 tries set up now"),
             said)
        clean = os.path.join(tmp, "clean.d.ts")
        write_text(clean, CLEAN_TEXT)
        cfg = json_of(os.path.join(run.dir, "run.json"))
        cfg["texts"]["clean"] = {"path": clean, "sha256": sha256(clean), "made": "by hand"}
        cfg["arms"]["clean"] = {"model": "haiku", "effort": "low", "files": {"lib-api.d.ts": "clean"}, "tries": 1}
        write_json(os.path.join(run.dir, "run.json"), cfg)
        said = set_up(Run(run.dir), pristine, os.path.join(tmp, "boxes"))
        must("a new arm with a clean text, beside an old arm with a faulty one: set up", "1 tries set up now" in said,
             said)
    with tempfile.TemporaryDirectory(prefix="exports-") as tmp:
        run, pristine = made_up_run(tmp, FAULTY, said=NAMED, note=NOTE)
        said = set_up(run, pristine, os.path.join(tmp, "boxes"))
        kept = os.path.join(run.try_dir("bare", "K1", 1), "setup.json")
        found = (json_of(kept).get("exports checked") or {}).get("bare") if os.path.exists(kept) else None
        want = {"index sha256": sha256(os.path.join(pristine, "packages", "babylon-lite", "src", "index.ts")),
                "values": 3, "not exported": 2, "names sha256": names_sum(["c", "hidden"])}
        must("setup of a named text: set up, and setup.json holds the count and the sha256", found == want,
             (said, found))
    with tempfile.TemporaryDirectory(prefix="exports-") as tmp:
        run, pristine = made_up_run(tmp, CLEAN_TEXT, note=NOTE)
        cfg = json_of(os.path.join(run.dir, "run.json"))
        cfg["arms"]["later"] = {"model": "haiku", "files": {"lib-api.d.ts": "bare"}, "tries": 1}  # no "effort"
        write_json(os.path.join(run.dir, "run.json"), cfg)
        boxes, err = os.path.join(tmp, "boxes"), None
        try:
            set_up(Run(run.dir), pristine, boxes)
        except KeyError as error:
            err = error
        must("setup that meets an error at a later try: no box is left, and nothing is written",
             err is not None and not (os.path.isdir(boxes) and os.listdir(boxes)) and not os.path.exists(run.tries),
             err)
    must("is_declarations, given texts that are a list, or a name that is a list: no error",
         is_declarations([], "x.d.ts", "a") and not is_declarations({"a": "x"}, "", ["a"]), None)

    # check-setups, on made-up trees of runs: each case gives the faults and the hand-outs it must count.
    start = "2026-12-08T00:00:00Z"
    for what, setup_time, checked, said, faults, held in [
        ("check-setups: a try set up before the start, with no record: passes", "2026-12-06T22:37:38Z", None, None,
         0, 0),
        ("check-setups: a try set up after the start, with no record (an older box.py): refused",
         "2026-12-09T10:00:00Z", None, None, 1, 1),
        ("check-setups: after the start, the record and run.json agree: passes", "2026-12-09T10:00:00Z",
         ["c", "hidden"], NAMED, 0, 1),
        ("check-setups: after the start, run.json changed to name fewer: refused", "2026-12-09T10:00:00Z",
         ["c", "hidden"], {"names": ["c"], "counted": COUNTED}, 1, 1),
        # No setup time: the setup.json is cut off, and cannot be read.
        ("check-setups: a setup.json that cannot be read: refused, with a fault and no stop", None, None, None, 1,
         0),
        ("check-setups: a setup.json whose \"exports checked\" is of the wrong type: refused, with a fault and no "
         "stop", "2026-12-09T10:00:00Z", "of the wrong type", None, 1, 0),
    ]:
        with tempfile.TemporaryDirectory(prefix="tree-") as tmp:
            run_dir = os.path.join(tmp, "runs", "x", "y", "r")
            os.makedirs(os.path.join(run_dir, "tries", "bare", "K1", "1"))
            entry = {"path": "/elsewhere/t.d.ts", "sha256": "ab" * 32, "made": "box.py declarations --no-comments"}
            if said:
                entry["not exported"] = said
            write_json(os.path.join(run_dir, "run.json"), {"texts": {"bare": entry}, "arms": {"bare": {
                "model": "haiku", "effort": "low", "files": {"api.d.ts": "bare"}, "tries": 1}}})
            made = {"set up": setup_time, "files": [{"in app as": "api.d.ts", "text": "bare", "sha256": "ab" * 32}]}
            if checked == "of the wrong type":
                made["exports checked"] = {"bare": "x"}
            elif checked is not None:
                made["exports checked"] = {"bare": {"index sha256": "cd" * 32, "values": 3,
                                                    "not exported": len(checked), "names sha256": names_sum(checked)}}
            kept = os.path.join(run_dir, "tries", "bare", "K1", "1", "setup.json")
            if setup_time:
                write_json(kept, made)
            else:
                write_text(kept, json.dumps(made)[:20])
            got = setup_faults(tmp, start)
        unreadable = not setup_time or checked == "of the wrong type"
        must(what, len(got[0]) == faults and got[1] == held
             and (not unreadable or all("cannot be read" in f for f in got[0])), got)
    with tempfile.TemporaryDirectory(prefix="tree-") as tmp:
        run_dir = os.path.join(tmp, "runs", "x", "y", "r")
        os.makedirs(os.path.join(run_dir, "tries", "bare", "K1", "1"))
        write_json(os.path.join(run_dir, "run.json"), {"texts": {"bare": "a string"}, "arms": {"bare": {
            "model": "haiku", "effort": "low", "files": {"api.d.ts": "bare"}, "tries": 1}}})
        write_json(os.path.join(run_dir, "tries", "bare", "K1", "1", "setup.json"), {
            "set up": "2026-12-09T10:00:00Z", "files": [{"in app as": "api.d.ts", "text": "bare"}],
            "exports checked": {"bare": {"names sha256": names_sum(["c"])}}})
        got = setup_faults(tmp, start)
        must("check-setups: a text in run.json that is a string, not an object: a fault, and no error",
             len(got[0]) == 1 and got[1] == 1, got)
        cfg = json_of(os.path.join(run_dir, "run.json"))
        cfg["texts"] = ["bare"]
        write_json(os.path.join(run_dir, "run.json"), cfg)
        got = setup_faults(tmp, start)
        must("check-setups: run.json's texts a list, not an object: a fault, and no error",
             len(got[0]) == 1 and got[1] == 1, got)
        write_json(os.path.join(run_dir, "tries", "bare", "K1", "1", "setup.json"), {
            "set up": "2026-12-09T10:00:00Z", "files": [{"in app as": "api.d.ts", "text": ["bare"]}],
            "exports checked": {}})
        got = setup_faults(tmp, start)
        must("check-setups: a file handed whose text is named by a list: a fault, and no error",
             len(got[0]) == 1 and "cannot be read" in got[0][0], got)
    with tempfile.TemporaryDirectory(prefix="uncounted-") as tmp:
        set_dir = os.path.join(tmp, "set")
        for t in ("K1", "K2"):
            os.makedirs(os.path.join(set_dir, "tasks", t))
        run_dir = os.path.join(tmp, "runs", "x", "r")
        os.makedirs(os.path.join(run_dir, "tries", "bare", "K1", "1"))
        write_json(os.path.join(run_dir, "tries", "bare", "K1", "1", "setup.json"), {"set up": "2026-12-09T10:00:00Z"})
        write_json(os.path.join(run_dir, "run.json"), {"set": "../../../set", "arms": {"bare": {}}})
        before = uncounted_faults(tmp)
        os.makedirs(os.path.join(set_dir, "tasks", "K1b"))
        after = uncounted_faults(tmp)
        write_json(os.path.join(run_dir, "run.json"), {"set": "../../../set", "tasks": ["K1", "K2"], "arms": {"bare": {}}})
        named = uncounted_faults(tmp)
        write_json(os.path.join(run_dir, "run.json"), {"set": "../../../set", "tasks": [], "arms": {"bare": {}}})
        empty = uncounted_faults(tmp)
        write_json(os.path.join(run_dir, "run.json"), {"set": "../../../set", "tasks": [{"x": 1}], "arms": {"bare": {}}})
        odd = uncounted_faults(tmp)
        must("check-setups: an empty \"tasks\" counts as naming none, and a list that is not of strings is a fault",
             len(empty) == 1 and "names no katas" in empty[0] and len(odd) == 1 and "cannot be read" in odd[0],
             (empty, odd))
        must("check-setups: a bout that names no katas, once a kept kata has a newer version, is a fault; "
             "one that names its katas is not", not before and len(after) == 1 and "K1" in after[0] and not named,
             (before, after, named))
    # The old names of the flags still land where the new ones do, and `--help` shows none of them.
    faults = oldflags.prove(make_parser, subcommands=True, pairs=[
        (["launch", "B", "--arm", "a", "--task", "k"], ["launch", "B", "--stance", "a", "--kata", "k"]),
        (["launch", "B", "--arm=a", "--task=k"], ["launch", "B", "--stance=a", "--kata=k"]),
        (["fake", "B", "--arm", "a", "--with", "plain"], ["fake", "B", "--stance", "a", "--with", "plain"]),
        (["forget", "B", "--arm", "a", "--task", "k"], ["forget", "B", "--stance", "a", "--kata", "k"]),
        (["answers", "B", "--task", "k", "--arm", "a"], ["answers", "B", "--kata", "k", "--stance", "a"]),
        (["check-tasks", "S"], ["check-katas", "S"]),
    ], state=lambda got: {key: value for key, value in vars(got).items() if key != "go"})
    must("the old flags and `check-tasks` give the same values as the new, and `--help` shows no old name",
         not faults, faults)
    must("an old name is mapped only as a whole flag, never after `--`, and `check-tasks` only first, and only in box.py",
         oldflags.rename(["launch", "B", "--task-force", "--stance", "check-tasks", "--", "--arm"])
         == ["launch", "B", "--task-force", "--stance", "check-tasks", "--", "--arm"]
         and oldflags.rename(["check-tasks", "S"]) == ["check-tasks", "S"]
         and oldflags.rename(["check-tasks", "S"], subcommands=True) == ["check-katas", "S"], "")
    # Run as the notes run it: an old flag must reach the same place as the new one. Without the call of
    # `oldflags.rename` in `main`, each of these is refused by the parser.
    missing = os.path.join(tempfile.gettempdir(), "no-such-bout")
    faults = oldflags.same_run(os.path.join(BENCH, "box.py"), [
        (["answers", missing, "--task", "k", "--arm", "a"], ["answers", missing, "--kata", "k", "--stance", "a"]),
        (["check-tasks", "--help"], ["check-katas", "--help"])])
    must("box.py, run with the old flags, does what it does with the new", not faults, faults)
    print(f"{len(done) - len(wrong)} of {len(done)} made-up cases as they must be")
    sys.exit(1 if wrong else 0)


# -------------------------------------------------------------------------------------------------- main

def make_parser():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="what", required=True)

    def machine(one, *names):
        for name in names:
            one.add_argument("--" + name)
        return one

    one = machine(sub.add_parser("declarations"), "pristine", "runner")
    one.add_argument("--out", required=True), one.add_argument("--no-comments", action="store_true")
    one.add_argument("--dirs", nargs="+", help="the library's source directories under src, joined in this order "
                     "(default: camera)")
    one.add_argument("--name", default="declarations", help="the file is NAME.d.ts, or NAME-bare.d.ts")
    one.add_argument("--public", action="store_true", help="cut the text down to what src/index.ts exports; "
                     "the file is NAME-public.d.ts, or NAME-public-bare.d.ts")
    one.set_defaults(go=declarations)
    one = machine(sub.add_parser("setup"), "boxes", "pristine")
    one.add_argument("run", metavar="BOUT")
    one.set_defaults(go=setup)
    one = machine(sub.add_parser("launch"), "raw")
    one.add_argument("run", metavar="BOUT"), one.add_argument("--stance", dest="arm", metavar="STANCE", action="append"), one.add_argument("--kata", dest="task", metavar="KATA", action="append")
    one.add_argument("--parallel", type=int, default=8), one.add_argument("--timeout", type=int, default=900)
    one.set_defaults(go=launch)
    one = sub.add_parser("fake")
    one.add_argument("run", metavar="BOUT"), one.add_argument("--stance", dest="arm", metavar="STANCE", required=True)
    one.add_argument("--with", dest="with_", required=True, choices=["reference", "plain"])
    one.add_argument("--over", action="store_true", help="play again attempts that were played by hand before")
    one.set_defaults(go=fake)
    one = sub.add_parser("forget")
    one.add_argument("run", metavar="BOUT"), one.add_argument("--stance", dest="arm", metavar="STANCE", required=True), one.add_argument("--kata", dest="task", metavar="KATA", action="append")
    one.add_argument("--n", type=int, action="append")
    one.set_defaults(go=forget)
    one = machine(sub.add_parser("grade"), "pristine", "runner")
    one.add_argument("run", metavar="BOUT"), one.add_argument("--again", action="store_true")
    one.add_argument("--parallel", type=int, default=1)
    one.set_defaults(go=grade)
    one = sub.add_parser("tally")
    one.add_argument("run", metavar="BOUT"), one.add_argument("--strict", action="store_true")
    one.set_defaults(go=tally)
    one = sub.add_parser("compare")
    one.add_argument("run", metavar="BOUT"), one.add_argument("--with-spoiled", action="store_true")
    one.set_defaults(go=compare)
    one = sub.add_parser("simulate")
    one.add_argument("run", metavar="BOUT")
    one.set_defaults(go=simulate)
    one = sub.add_parser("answers")
    one.add_argument("run", metavar="BOUT"), one.add_argument("--kata", dest="task", metavar="KATA", required=True), one.add_argument("--stance", dest="arm", metavar="STANCE", action="append")
    one.set_defaults(go=answers)
    one = machine(sub.add_parser("check-katas"), "pristine", "runner")
    one.add_argument("set"), one.add_argument("--window", choices=["stub", "none"], default="stub")
    one.set_defaults(go=check_tasks)
    one = sub.add_parser("scan")
    one.add_argument("files", nargs="+")
    one.set_defaults(go=scan)
    sub.add_parser("check-setups").set_defaults(go=check_setups)
    sub.add_parser("selfcheck").set_defaults(go=selfcheck)
    return parser


def main():
    args = make_parser().parse_args(oldflags.rename(sys.argv[1:], subcommands=True))
    args.go(args)


if __name__ == "__main__":
    main()
