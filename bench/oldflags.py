"""The old names of some flags, mapped to the new ones, before a script parses its command line.

The glossary renamed some words on 2026-12-11, and the flags followed. Commands in old notes under `runs/` still
use the old flags, so they must keep working. A script calls `rename(sys.argv[1:])` and parses the result. Its
parser knows only the new names, so `--help` shows only those.

An argument is mapped when it is exactly an old flag, or starts with `OLD=`. Nothing after a bare `--` is
mapped. A subcommand is mapped only where it stands first. No value is ever mapped.
"""
import re

FLAGS = {"--arm": "--stance", "--subject": "--student", "--tries": "--attempts", "--runs": "--bouts",
         "--task": "--kata", "--tasks": "--katas", "--each-task": "--each-kata"}
SUBCOMMANDS = {"check-tasks": "check-katas"}
# What `--help` must not show.
OLD = re.compile(r"--(arm|subject|tries|runs|tasks?|each-task)\b|check-tasks")


def rename(argv):
    out = []
    for i, arg in enumerate(argv):
        if arg == "--":
            return out + list(argv[i:])
        if i == 0 and arg in SUBCOMMANDS:
            arg = SUBCOMMANDS[arg]
        flag, equals, value = arg.partition("=")
        if flag in FLAGS and (not equals or arg.startswith(flag + "=")):
            arg = FLAGS[flag] + equals + value
        out.append(arg)
    return out


def parsers(parser):
    """The parser and each of its subparsers, by name."""
    found = {"": parser}
    for action in parser._actions:
        if hasattr(action, "choices") and isinstance(action.choices, dict):
            found.update(action.choices)
    return found


def prove(make_parser, pairs, state):
    """Each pair is an old command line and the new one: both must parse to the same values. `--help` of the
    parser and of each subcommand must show no old name. `state(namespace)` is the part of the values to compare.
    Returns the faults, as lines."""
    faults = []
    for old, new in pairs:
        got = []
        for argv in (old, new):
            try:
                got.append(state(make_parser().parse_args(rename(argv))))
            except SystemExit:
                got.append("refused")
        if got[0] != got[1] or got[1] == "refused":
            faults.append(f"{' '.join(old)!r} gave {got[0]!r}, and {' '.join(new)!r} gave {got[1]!r}")
    for name, one in parsers(make_parser()).items():
        for line in one.format_help().splitlines():
            if OLD.search(line):
                faults.append(f"`{name} --help` shows an old name: {line.strip()!r}")
    return faults
