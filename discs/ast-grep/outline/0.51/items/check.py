#!/usr/bin/env python3
"""Check which items each row of this area's glossary lists, and not only how many.

Usage: check.py <ast-grep binary>

`ley check` holds each row of `ley.toml` to nothing, one item, or some. This runs each row's command with `--json=stream`
and compares the items that come back, each as `type:name`, with the list written here. So a row that says
"a method is not an item" is held to listing nothing, and a row that says "each `let`" to the right names.
The lists were read from ast-grep 0.51.2 and checked by hand against the files of the `demo` folders.

Written 2026-12-15 by Claude Opus 5.5, for ironblock/Kung-Fu#49, after `outline/0.51/items/outline2/check.py`.
"""
import json
import os
import shlex
import subprocess
import sys
import tomllib

HERE = os.path.dirname(os.path.abspath(__file__))

# Each row of the glossary, in its order: its name, its command, and the items it lists.
SHOWN = [
    ("outline of a directory", "ast-grep outline demo",
     ["function:tally", "function:settle", "class:Board", "constant:LIMIT", "variable:spare", "constant:loud", "variable:soft", "module:exports", "module:\"./paint.js\"", "module:\"./tint.js\""]),
    ("outline of a directory", "ast-grep outline demo-hidden",
     []),
    ("outline of a file", "ast-grep outline demo/facts.js",
     ["function:tally", "function:tallyAll", "function:settle", "class:Board", "class:Shelf", "constant:LIMIT", "constant:floor", "variable:spare", "variable:slack", "function:helper", "function:later", "constant:loud", "variable:soft", "constant:made", "module:exports", "module:\"./paint.js\"", "module:\"./tint.js\""]),
    ("outline of a file", "ast-grep outline demo-hidden/hidden.js",
     ["function:hidden"]),
    ("outline of a file", "ast-grep outline demo-unlisted/unlisted.js",
     []),
    ("outline items", "ast-grep outline --items structure demo",
     ["function:tally", "function:tallyAll", "function:settle", "class:Board", "class:Shelf", "constant:LIMIT", "constant:floor", "variable:spare", "variable:slack", "function:helper", "function:later", "constant:loud", "variable:soft", "constant:made", "module:exports", "module:\"./paint.js\"", "module:\"./tint.js\""]),
    ("outline items", "ast-grep outline --items exports demo",
     ["function:tally", "function:settle", "class:Board", "constant:LIMIT", "variable:spare", "constant:loud", "variable:soft", "module:exports", "module:\"./paint.js\"", "module:\"./tint.js\""]),
    ("outline items", "ast-grep outline --items imports demo",
     ["module:\"./tint.js\"", "module:\"./paint.js\""]),
    ("outline items", "ast-grep outline --items all demo",
     ["module:\"./tint.js\"", "module:\"./paint.js\"", "function:tally", "function:tallyAll", "function:settle", "class:Board", "class:Shelf", "constant:LIMIT", "constant:floor", "variable:spare", "variable:slack", "function:helper", "function:later", "constant:loud", "variable:soft", "constant:made", "module:exports", "module:\"./paint.js\"", "module:\"./tint.js\""]),
    ("outline items", "ast-grep outline --items structure demo-hidden",
     ["function:hidden"]),
    ("outline items", "ast-grep outline --items exports demo-hidden",
     []),
    ("outline items", "ast-grep outline --items imports demo-hidden",
     ["module:\"./tint.js\""]),
    ("outline type", "ast-grep outline --items structure --type function,class demo",
     ["function:tally", "function:tallyAll", "function:settle", "class:Board", "class:Shelf", "function:helper", "function:later"]),
    ("outline type", "ast-grep outline --items structure --type function demo",
     ["function:tally", "function:tallyAll", "function:settle", "function:helper", "function:later"]),
    ("outline type", "ast-grep outline --items structure --type constant demo",
     ["constant:LIMIT", "constant:floor", "constant:loud", "constant:made"]),
    ("outline type", "ast-grep outline --items structure --type variable demo",
     ["variable:spare", "variable:slack", "variable:soft"]),
    ("outline type", "ast-grep outline --items all --type module demo",
     ["module:\"./tint.js\"", "module:\"./paint.js\"", "module:exports", "module:\"./paint.js\"", "module:\"./tint.js\""]),
    ("outline type", "ast-grep outline --items structure --type method demo",
     []),
    ("outline type", "ast-grep outline --items structure --type function demo-arrow/arrows.js",
     ["function:helper"]),
    ("outline type", "ast-grep outline --items structure --type constant demo-arrow/arrows.js",
     ["constant:loud"]),
    ("outline match", "ast-grep outline --items structure --match tally demo",
     ["function:tally", "function:tallyAll", "function:settle"]),
    ("outline match", "ast-grep outline --items structure --match '^const ' demo",
     []),
    ("outline match", "ast-grep outline --items structure --match '^helper = ' demo",
     ["function:helper"]),
    ("outline match", "ast-grep outline --items structure --match '^later = ' demo",
     ["function:later"]),
    ("outline match", "ast-grep outline --items imports --match '^\"\\./paint\\.js\"$' demo",
     ["module:\"./paint.js\""]),
    ("outline match", "ast-grep outline --items exports --match '^exports$' demo",
     ["module:exports"]),
    ("outline match", "ast-grep outline --items all --type module --match '^\"' demo",
     ["module:\"./tint.js\"", "module:\"./paint.js\"", "module:\"./paint.js\"", "module:\"./tint.js\""]),
    ("outline match", "ast-grep outline --items structure --match inner demo",
     []),
    ("outline match", "ast-grep outline --items all --match old demo",
     []),
    ("outline of TypeScript", "ast-grep outline --items structure --type interface demo-ts",
     ["interface:Shape", "interface:Hidden"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type struct demo-ts",
     ["struct:Size", "struct:Pair"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type enum demo-ts",
     ["enum:Tone"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type constant demo-ts",
     ["constant:unit", "constant:hidden", "constant:spare"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type variable demo-ts",
     ["variable:hidden", "variable:shared", "variable:spare"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type constant,variable demo-ts",
     ["constant:unit", "constant:hidden", "variable:shared", "constant:spare"]),
    ("outline of TypeScript", "ast-grep outline --items imports --type module demo-ts",
     ["module:\"./hue.js\""]),
    ("outline of TypeScript", "ast-grep outline --items structure --type interface demo-nested",
     ["interface:Top", "interface:Part", "interface:Local", "interface:Seen"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type struct,enum demo-nested",
     ["struct:Side", "enum:Mode"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type class demo-nested",
     ["class:Crate", "class:Helper", "class:Host"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type function demo-nested",
     ["function:make", "function:part", "function:build", "function:tick"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type constant,variable demo-nested",
     []),
    ("outline of TypeScript", "ast-grep outline --items structure --type class,function demo-nested",
     ["class:Crate", "class:Host", "function:part", "function:build", "function:make"]),
    ("outline of TypeScript", "ast-grep outline --items structure demo-nested",
     ["module:Kit", "class:Host", "interface:Top", "function:build", "function:make"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type class --match '^Helper$' demo-nested",
     ["class:Helper"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type class,function --match '^Helper$' demo-nested",
     []),
    ("outline of TypeScript", "ast-grep outline --items structure --match '^Helper$' demo-nested",
     []),
    ("outline of TypeScript", "ast-grep outline --items structure --type class --match '^Tool$' demo-nested",
     []),
    ("outline of TypeScript", "ast-grep outline --items structure --type function demo-arrow/typed.ts",
     ["function:helper"]),
    ("outline of TypeScript", "ast-grep outline --items structure --type constant,variable demo-arrow/typed.ts",
     []),
]


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: check.py <ast-grep binary>")
    binary = os.path.abspath(sys.argv[1])
    rows = tomllib.load(open(os.path.join(HERE, "ley.toml"), "rb"))["row"]
    if len(rows) != len(SHOWN):
        sys.exit(f"{len(rows)} rows in the glossary, and {len(SHOWN)} lists here")
    bad = 0
    for n, (row, (name, run, expected)) in enumerate(zip(rows, SHOWN), 1):
        if (row["name"], row["run"]) != (name, run):
            print(f"row {n} is {row['name']!r}, {row['run']!r}, and the list here is for {name!r}, {run!r}")
            bad += 1
            continue
        argv = shlex.split(run)
        ran = subprocess.run([binary, "outline", "--json=stream"] + argv[2:], cwd=HERE, capture_output=True, text=True)
        found = [f"{item['symbolType']}:{item['name']}" for line in ran.stdout.splitlines() if line.strip()
                 for item in json.loads(line)["items"]]
        # The files of a folder come back in either order, so the lists are compared as sorted.
        if ran.returncode != 0 or sorted(found) != sorted(expected):
            print(f"row {n} lists {found}, not {expected}: {run}\n{ran.stderr}")
            bad += 1
        elif row.get("count", 1) != (len(expected) if len(expected) < 2 else "some"):
            print(f"row {n} says {row.get('count', 1)}, and its list has {len(expected)}")
            bad += 1
    if bad:
        sys.exit(f"{bad} of {len(rows)} rows differ")
    print(f"all {len(rows)} rows list the items written here")


if __name__ == "__main__":
    main()
