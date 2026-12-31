#!/usr/bin/env python3
"""Check that the test of a technique does not match the words of an error, as "What a test matches" in
`design/discs.md` says.

    wording.py check AST_GREP [ROOT]    check each test that a technique under ROOT/discs names
    wording.py selfcheck AST_GREP       try the check on made-up tests

A technique of an `items.toml` names its tests in `probes`. This reads each of those files, and each other
`.ts` file in the same folder, because a test may read a message through a helper. It reports two things:

- an argument of `toThrow` or `toThrowError` that is not the name of a class, such as a string or a pattern; and
  any use of `toThrowErrorMatchingSnapshot` or `toThrowErrorMatchingInlineSnapshot`.
- a read of `.message`.

A match passes when a comment that starts with `wording:` stands on the same line, or alone on the line before.
The comment says why the words matter, or why nothing else shows the fact.

`bench/wording-kept.txt` lists the files that matched words before the rule. They are evidence, so they are not
edited, and the check passes them. It fails when a listed file is gone or has nothing to report, so the list
only gets shorter.

It reads the code with ast-grep. It does not see a message that is read another way, such as `String(error)`
or `const { message } = error`. A reviewer looks for those.

Written 2026-12-31 by Claude Opus 5.6, for ironblock/Kung-Fu#69.
"""
import glob
import json
import os
import re
import subprocess
import sys
import tempfile
import tomllib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEPT = "bench/wording-kept.txt"
A_CLASS = re.compile(r"[A-Z]\w*(\.[A-Z]\w*)*")
RULES = """
id: throws
language: typescript
rule:
  kind: call_expression
  has:
    field: function
    kind: member_expression
    has: {field: property, regex: ^toThrow}
---
id: message
language: typescript
rule:
  kind: member_expression
  has: {field: property, regex: ^message$}
---
id: comment
language: typescript
rule: {kind: comment}
"""


def files_of(root):
    """The tests that techniques name, and the other TypeScript files beside them, as paths from `root`."""
    found = set()
    for path in glob.glob(os.path.join(root, "discs/*/*/*/items/items.toml")):
        for item in tomllib.load(open(path, "rb")).get("item", []):
            for test in item.get("probes", []):
                found.add(test)
                beside = glob.glob(os.path.join(root, os.path.dirname(test), "*.ts"))
                found.update(os.path.relpath(p, root) for p in beside if not p.endswith(".test.ts"))
    return sorted(found)


def matches(binary, root, files):
    """What ast-grep finds in the files: path -> rule -> list of matches."""
    ran = subprocess.run([binary, "scan", "--inline-rules", RULES, "--json=stream", "--no-ignore", "hidden",
                          "--no-ignore", "vcs", *files], cwd=root, capture_output=True, text=True)
    if ran.returncode or ran.stderr.strip():
        sys.exit(f"wording.py: ast-grep did not run as it should: {ran.stderr.strip()}")
    found = {}
    for line in ran.stdout.splitlines():
        match = json.loads(line)
        found.setdefault(os.path.normpath(match["file"]), {}).setdefault(match["ruleId"], []).append(match)
    return found


def on_words(match):
    """Whether a `toThrow…` call says anything of the message."""
    call = match["text"]
    name = re.search(r"\.\s*(toThrow\w*)\s*(?:<[^()]*>)?\(", call)
    if name and "Snapshot" in name[1]:
        return True
    argument = call[name.end():].strip().rstrip(")").strip().rstrip(",") if name else call
    return bool(argument) and not A_CLASS.fullmatch(argument)


def faults_of(found, text):
    """The lines, counted from 1, of one file that match words with no comment that says why."""
    lines = text.splitlines()
    excused = set()
    for comment in found.get("comment", []):
        if not re.match(r"(//|/\*)\s*wording:\s*\S", comment["text"]):
            continue
        first, last = comment["range"]["start"], comment["range"]["end"]["line"]
        excused.update(range(first["line"], last + 1))
        if not lines[first["line"]][:first["column"]].strip():
            excused.add(last + 1)
    # A long chain starts lines above its `toThrow`, so the end of a call is the line that counts.
    at = [m["range"]["end"]["line"] for m in found.get("message", [])]
    at += [m["range"]["end"]["line"] for m in found.get("throws", []) if on_words(m)]
    return sorted({line + 1 for line in at if line not in excused})


def check(binary, root=ROOT, say=print):
    """The faults of every test that a technique names, as lines to print."""
    files = files_of(root)
    kept_path = os.path.join(root, KEPT)
    kept = [line for line in open(kept_path, encoding="utf-8").read().splitlines() if line and line[0] != "#"] \
        if os.path.isfile(kept_path) else []
    wrong = [f"{path} is named by a technique, and is not there" for path in files
             if not os.path.isfile(os.path.join(root, path))]
    files = [path for path in files if os.path.isfile(os.path.join(root, path))]
    found = matches(binary, root, files) if files else {}
    left = set(kept)
    for path in files:
        lines = faults_of(found.get(path, {}), open(os.path.join(root, path), encoding="utf-8").read())
        if path in left:
            if lines:
                left.discard(path)
            continue
        wrong += [f"{path}:{line} matches the words of an error, with no `wording:` comment that says why"
                  for line in lines]
    wrong += [f"{KEPT} lists {path}, which has nothing to report" for path in sorted(left)]
    if not wrong:
        say(f"{len(files)} files of the techniques' tests, {len(kept)} of them kept from before the rule: "
            f"no other matches the words of an error")
    return wrong


HELPER = "export const thrown = (f) => { try { f(); } catch (error) { return error.message; } };\n"
# What each made-up test holds, and the lines that the check must report in it.
CASES = [
    ("a string", 'expect(f).toThrow("not found");\n', [1]),
    ("a pattern", "expect(f).toThrow(/not found/);\n", [1]),
    ("a template", "expect(f).toThrowError(`no ${name}`);\n", [1]),
    ("an error built with words", 'expect(f).toThrow(new Error("no"));\n', [1]),
    ("a promise", 'await expect(p).rejects.toThrow("no");\n', [1]),
    ("a call over three lines", 'expect(\n  f\n).toThrow("no");\n', [3]),
    ("a snapshot of the words", "expect(f).toThrowErrorMatchingInlineSnapshot();\n", [1]),
    ("a message that is read", "expect(error.message).toBe(words);\n", [1]),
    ("a message that may not be there", "expect(error?.message).toBe(words);\n", [1]),
    ("no argument", "expect(f).toThrow();\n", []),
    ("a class", "expect(f).toThrow(FileNotFoundError);\n", []),
    ("a class of a module", "expect(f).toThrow(Files.NotFoundError);\n", []),
    ("words in a comment and a string", '// f throws error.message\nconst a = "x.message";\n', []),
    ("a reason on the line", "expect(f).toThrow(/a/); // wording: the technique quotes it\n", []),
    ("a reason on the line before", "// wording: the technique quotes it\nexpect(f).toThrow(/a/);\n", []),
    ("a reason for another line", "g(error.message); // wording: quoted\nexpect(f).toThrow(/a/);\n", [2]),
    ("a comment that gives no reason", "// it throws\nexpect(f).toThrow(/a/);\n", [2]),
    ("a reason that is empty", "expect(f).toThrow(/a/); // wording:\n", [1]),
]


def selfcheck(binary):
    """Try the check on made-up tests, one case at a time. Returns what went wrong."""
    wrong = []

    def attempt(name, tests, kept, wanted):
        with tempfile.TemporaryDirectory() as root:
            items = os.path.join(root, "discs/target/area/1/items")
            os.makedirs(items)
            os.makedirs(os.path.join(root, "runs/tests"))
            os.makedirs(os.path.join(root, "bench"))
            probes = [path for path in tests if path.endswith(".test.ts")] or ["runs/tests/gone.test.ts"]
            with open(os.path.join(items, "items.toml"), "w", encoding="utf-8") as out:
                out.write(f"[[item]]\nid = \"one\"\nprobes = {json.dumps(probes)}\n")
            for path, text in tests.items():
                with open(os.path.join(root, path), "w", encoding="utf-8") as out:
                    out.write(text)
            with open(os.path.join(root, KEPT), "w", encoding="utf-8") as out:
                out.write("# a comment\n" + "".join(f"{path}\n" for path in kept))
            got = check(binary, root, say=lambda line: None)
        starts = [line.split(" ")[0] for line in got]
        if starts != wanted:
            wrong.append(f"{name}: wanted {wanted}, and got {got}")

    one, helper = "runs/tests/one.test.ts", "runs/tests/lib.ts"
    for name, text, lines in CASES:
        attempt(name, {one: text}, [], [f"{one}:{line}" for line in lines])
    bad, good = CASES[0][1], CASES[9][1]
    attempt("a helper beside a test", {one: good, helper: HELPER}, [], [f"{helper}:1"])
    attempt("a kept test", {one: bad}, [one], [])
    attempt("a kept test that has nothing to report", {one: good}, [one], [KEPT])
    attempt("a kept test that is gone", {one: good}, ["runs/tests/two.test.ts"], [KEPT])
    attempt("a test that is not there", {}, [], ["runs/tests/gone.test.ts"])
    if not wrong:
        print(f"all {len(CASES) + 5} made-up cases come out as they should")
    return wrong


def main():
    if len(sys.argv) not in (3, 4) or sys.argv[1] not in ("check", "selfcheck") or \
            (sys.argv[1] == "selfcheck" and len(sys.argv) == 4):
        sys.exit("usage: wording.py check AST_GREP [ROOT] | selfcheck AST_GREP")
    binary = os.path.abspath(sys.argv[2])
    wrong = selfcheck(binary) if sys.argv[1] == "selfcheck" else check(binary, *sys.argv[3:])
    for line in wrong:
        print(line)
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
