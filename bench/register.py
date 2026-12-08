#!/usr/bin/env python3
"""Each disc's register: comparisons from its runs, each with the run's own words for what its rule answered. And its check.

    register.py check [FILE ...] [--target NAME]
    register.py check --front FILE
    register.py selfcheck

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
finding in a table. A front page is written by hand, after the runs, and nothing else holds it to them.
`--front FILE` checks a draft in place of `README.md`. The table must be written in one form. A row
or a number written another way fails, where this check can see it:
  - the page has one `## Status`, which holds one table, with a blank line or the heading above it. Each
    of its lines starts with `|`, and no other line of the section is a line of dashes, as a second
    table's would be. Its heading, its line of dashes and each row have three cells. No run is in
    it twice;
  - a row's first cell is one link to `runs/<target>/<area>/<run>`, which is there, with the run's name
    in backticks as its words. Its second cell holds no number with a sign;
  - its last cell is one claim, or more with `;` between. A claim holds one number, as +0.26, or one
    with its interval, as "+0.26 (+0.08 to +0.44)". Every number has its sign and two decimals, and a
    claim holds no other digit outside backticks. Before the number a claim names two arms in
    backticks, or none, and it has no backticks after;
  - each number is in a note of the run, as a number of its own and not a part of a longer one;
  - the target has a register;
  - a claim that names two arms: a comparison of that run, of those arms in that order, is shown, for,
    and the numbers of its `says` begin with the claim's. "Of that run" means the run is the first in
    the comparison's `runs`;
  - a row's first claim, if it names no arms: the run has one comparison that is shown, for, and no
    more, and the numbers of its `says` begin with the claim's;
  - a later claim that names no arms, as "+0.39 carried", is held to the note alone;
  - where the paragraph above the table counts the runs, as "Five runs", the table has that many rows.
    Only the first such count is read, and only as one word up to twenty, or in digits;
  - a claim that names its arms, and a row's first claim if it names none: its comparison is of the kind
    the finding is about. That is an arm given notes or other texts built from items beside the bare
    declarations, set against an arm given the bare declarations alone, by pass rate. It is read from the
    register writer's words: `texts` is not empty, `gives` begins "the bare declarations and" or "the bare
    declarations of <directory> and", `measure` begins "pass rate", and `against` is "the bare declarations
    alone" or "the bare type declarations of the <area> code" of its own area, with or without its bytes in
    brackets. Recipes built from items are of the kind, as notes are;
  - every pair of arms that a comparison of that kind sets, in any register, whatever its rule answered,
    is named in the section as "`a` against `b`", in a row of the table or in a paragraph, with the
    comparison's first run the last run whose name is in backticks before it. A pair whose rule answered
    "shown", for, is named in a row. The table's heading and its line of dashes name nothing. One naming
    covers every comparison of the pair, on all tasks and on one kind of task;
  - the section is prose, a table and change notes. No line in it holds a "<" followed by an ASCII letter, "/",
    "!" or "?", which may open HTML, in a code span too; or a fence (``` or ~~~); or "]:", as a link
    definition does. None is indented by four columns or more, or is a heading, a heading's underline or a
    break, or begins as a quote or a list item, even inside a paragraph. Each "*(" in it, and so each "**(",
    opens a change note that begins "*(Changed", "*(Added", "*(Corrected" or "*(Written" and then a real
    date, as 2026-12-07, and closes with ")*" before the next opens. Each ")*" closes one. A change note
    names nothing, since it may quote words taken out. Each fault of this kind is given with its line, but
    of the change notes only the first fault is given.
The register check holds the words this reads. In an entry with `texts`, `gives`, `against` and `measure` must
each match a form this file knows (see GIVES_BESIDE, GIVES_IN_PLACE, ALONE, MORE, FULL and MEASURES), so a
wording outside them fails there. Most of these forms end in free words, and an entry is read as its form
says. So an entry of the kind worded in another known form is missed, as one whose `against` is "the bare
declarations and none of the notes". An arm built from items whose entry has no `texts` is missed. A
front page whose finding is of another kind fails until check_front learns that kind. Of a pair named
outside the table it checks only that it is named, not what the words around it say.
It cannot tell that a row's words are true, or that a claim with no arms is about the pair its words
describe. Where a run has several comparisons of the same two arms that are shown, for, as on all tasks
and on one kind of task, any of them satisfies a claim. It does not see a table written as HTML, or a
number in words. It reads the section's words as prose, not as a viewer sees them, so words that Markdown
shows another way or not at all, as a link's address or title, can still name a pair. "Fixed before it
ran", above the table, is checked by nothing here. A finding whose comparison is shown, against, or whose
`says` gives no number of this form, or whose runs are under `runs/_across`, cannot be in the table until
check_front is changed.
`selfcheck` tries both checks on made-up registers and front pages. Some must pass. Each of the others
holds a fault, and the check must name it. They cover only some of the faults above: the forms of an
entry with `texts`, each part of the kind, the naming of pairs and the table's heading, the refusals in
the section, the change notes, and a number in no note of its run.
(Added 2026-12-06 by Claude Fable 5.2, at the maintainer's ask, and made strict after a review. The kind,
the naming of every comparison of it, the forms of an entry with `texts`, the refusals in the section and
`selfcheck` added 2026-12-07 by Claude Opus 5.5: a review found a run of that kind that the section had
never named, and a row of another kind in the table, and two more found ways around the first form of
these checks. This said that it cannot tell that a comparison is of the kind the table's heading names.)

It exits with 1 when anything is wrong. It cannot tell that a quote answers this pair and not another of
the same run, that `outcome` and `way` follow from the quote, that the arms are the right way round, that a
later line of the note took the quote back, or that a text is the one the arm handed; a reader does that. Written 2026-12-03 by Claude Opus 5.5,
for issue #6, and mended that day after a review. The same day `[[need]]` was renamed `[[comparison]]`, since a comparison and
its answer do not say what a model needs.
"""
import argparse
import datetime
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
SIGNS = "+\\-\u2212"  # the notes write a minus as U+2212, and a row may write either
NUMBER = re.compile(rf"(?<![\d.{SIGNS}])[{SIGNS}]\d+\.\d\d(?!\d|\.\d)")
NUMBER_LIKE = re.compile(rf"[{SIGNS}]?\d+\.\d+")
RUN_LINK = re.compile(r"\[`([^`\]]+)`\]\((runs/([^/)\s#]+)/([^/)\s#]+)/([^/)\s#]+))/?\)")
COUNT = {w: n for n, w in enumerate("one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
                                    "fifteen sixteen seventeen eighteen nineteen twenty".split(), 1)}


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
        if "texts" in entry:
            wrong += [f"{at}: {fault}" for fault in unread_forms(entry)]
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


KIND = "notes or other texts built from items, given beside the bare declarations, against those declarations alone, by pass rate"
RUN_NAMED = re.compile(r"`(\d{4}-\d\d-\d\d-[A-Za-z0-9-]+)`")
# The forms an entry with `texts` words what its arm was given, what it was set against, and what was measured.
# An entry with `texts` in another form is refused by check_file, so that a wording outside them fails. Most end
# in free words, and an entry is read as its form says.
GIVES_BESIDE = re.compile(r"the bare declarations (?:of [\w/-]+ )?and .+")
GIVES_IN_PLACE = re.compile(r".+(?:alone, with no declarations|, and no declarations)\b.*")
ALONE = re.compile(r"the bare (?:declarations alone|type declarations of the ([\w-]+) code)(?: \([\d,]+ bytes\))?")
MORE = re.compile(r"the bare declarations and (?!nothing\b|no\b).+|the same .+ beside the bare declarations")
FULL = re.compile(r"the (?:type )?declarations with the makers' comments(?: \([\d,.]+ (?:bytes|KB)\))?")
MEASURES = ("pass rate", "harm", "output tokens")
# A dated change note under Status: it may quote words taken out, so it names nothing.
NOTE_OPEN = re.compile(r"\*\((?:Changed|Added|Corrected|Written) (\d{4}-\d\d-\d\d)\b")
# A table's line of dashes, which GFM needs under a table's heading; a second table must have one.
DASHES = re.compile(r" {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*")
CHANGE_NOTE = re.compile(r"\*\((?:Changed|Added|Corrected|Written) \d{4}-\d\d-\d\d\b.*?\)\*", re.S)


def unread_line(line):
    """What in a line under Status this check would have to read as Markdown, or None."""
    if re.search(r"<[A-Za-z/!?]", line):
        return "a \"<\" that may open HTML"
    if "```" in line or "~~~" in line:
        return "a fence"
    if "]:" in line:
        return "\"]:\", as a link definition does"
    if line.strip() and len(line.expandtabs(4)) - len(line.expandtabs(4).lstrip(" ")) >= 4:
        return "a line indented by four columns or more"
    if re.match(r" {0,3}>", line):
        return "a quote"
    if re.match(r" {0,3}(?:#{1,6}(?:[ \t]|$)|(?:=+|-+)[ \t]*$|([-*_])(?:[ \t]*\1){2,}[ \t]*$)", line):
        return "a line that may be read as a heading, a heading's underline or a break"
    if re.match(r" {0,3}(?:[-*+]|\d{1,9}[.)])(?:[ \t]|$)", line):
        return "a line that begins as a list item"
    return None


def real_date(text):
    try:
        datetime.date.fromisoformat(text)
    except ValueError:
        return False
    return True


def unread_forms(entry):
    """What in an entry with `texts` is worded in no form this file reads."""
    faults = []
    gives, against, measure = entry["gives"], entry["against"], entry["measure"]
    if not (GIVES_BESIDE.fullmatch(gives) or GIVES_IN_PLACE.fullmatch(gives)):
        faults.append("its `gives` is in no form check_front reads. Beside the bare declarations write \"the bare "
                      "declarations and\" what more, or \"the bare declarations of <directory> and\" what more; in their place, "
                      "write the text's words and then \"alone, with no declarations\" or \", and no declarations\"")
    alone = ALONE.fullmatch(against)
    if alone and alone.group(1) and alone.group(1) != entry["area"]:
        faults.append(f"its `against` names the {alone.group(1)} code, and its area is {entry['area']}")
    if not (alone or MORE.fullmatch(against) or FULL.fullmatch(against)):
        faults.append("its `against` is in no form check_front reads. For the bare declarations alone write \"the bare "
                      "declarations alone\" or \"the bare type declarations of the <area> code\", with the bytes in brackets "
                      "if you like; for more, \"the bare declarations and\" what more, or \"the same <text> beside the bare "
                      "declarations\"; for the declarations with comments, \"the declarations with the makers' comments\"")
    if not measure.startswith(MEASURES):
        faults.append(f"its `measure` begins with none of {', '.join(MEASURES)}")
    return faults


def beside(entry):
    """An arm given notes or other texts built from items beside the bare declarations, compared by pass rate."""
    gives, texts, measure = entry.get("gives"), entry.get("texts"), entry.get("measure")
    return (isinstance(texts, list) and bool(texts) and isinstance(gives, str) and isinstance(measure, str)
            and bool(GIVES_BESIDE.fullmatch(gives)) and measure.startswith("pass rate"))


def not_of_the_kind(entry):
    """Why a comparison is not of the kind the front page's finding is about, or None when it is: `beside`, and set
    against an arm given the bare declarations alone. It is read from the register writer's words. check_file holds
    every entry with `texts` to the forms above, so a wording outside them fails there; one inside them is read as
    its form says. An entry with no `texts` is not of the kind, and an arm built from items whose entry lacks
    `texts` is missed."""
    texts, gives, measure, against = (entry.get(k) for k in ("texts", "gives", "measure", "against"))
    if not (isinstance(texts, list) and texts):
        return "its `texts` is empty or not there"
    if not (isinstance(gives, str) and GIVES_BESIDE.fullmatch(gives)):
        return "its `gives` does not begin \"the bare declarations and\" or \"the bare declarations of <directory> and\""
    if not (isinstance(measure, str) and measure.startswith("pass rate")):
        return "its `measure` does not begin \"pass rate\""
    alone = ALONE.fullmatch(against) if isinstance(against, str) else None
    if not alone or (alone.group(1) and alone.group(1) != entry.get("area")):
        return "its `against` is not the bare declarations alone of its own area"
    return None


def of_the_kind(entry):
    return not_of_the_kind(entry) is None


def plain(number):
    return number.replace("\u2212", "-")


def numbers_of(text):
    return [plain(n) for n in NUMBER.findall(text)]


def check_front(path):
    """The table under the front page's Status, against the registers and the notes of the runs it names."""
    name = os.path.relpath(path, ROOT) if path.startswith(ROOT) else path
    try:
        lines = open(path, encoding="utf-8").read().split("\n")  # as Markdown counts lines
    except (OSError, ValueError) as err:
        return [f"{name}: cannot be read: {err}"], 0
    change = "if the finding's runs are named another way now, change check_front"
    heads = [n for n, line in enumerate(lines) if line.rstrip() == "## Status"]
    if len(heads) != 1:
        return [f"{name}: it should have one `## Status` heading, and has {len(heads)}; {change}"], 0
    end = next((n for n in range(heads[0] + 1, len(lines)) if lines[n].startswith("## ")), len(lines))
    # A table is the lines from one that starts with `|` to the next blank line. Markdown also takes a
    # line with no `|` at its start as a row of the table above it, so such a line is refused below.
    # A blank line holds only spaces and tabs, as GFM counts it: a line of other white space, such as a
    # no-break space, is not blank, and a renderer reads it, and the lines after it, as rows of the table.
    tables, n = [], heads[0] + 1
    while n < end:
        if lines[n].lstrip().startswith("|"):
            start = n
            while n < end and lines[n].strip(" \t"):
                n += 1
            tables.append((start, lines[start:n]))
        else:
            n += 1
    if len(tables) != 1:
        return [f"{name}: `## Status` should hold one table, and holds {len(tables)}; {change}"], 0
    start, table = tables[0]
    loose = [line for line in table if not line.startswith("|")]
    if loose:
        return [f"{name}: each line of the table under `## Status` should start with `|`; this one does not: {loose[0][:60]}"], 0
    if len(table) < 3 or len(table[0].strip().strip("|").split("|")) != 3 or not re.fullmatch(r"\|(\s*:?-+:?\s*\|){3}", table[1].rstrip()):
        return [f"{name}: the table under `## Status` should have a heading of three cells, a line of dashes for three, and a row or more"], 0
    rows = table[2:]
    wrong = []
    if start - 1 != heads[0] and lines[start - 1].strip(" \t"):
        wrong.append(f"{name}, line {start + 1}: the table under `## Status` should have a blank line above it; some "
                     f"renderers, as pandoc, read a table under a line of prose as part of that prose")
    above = []
    for line in reversed(lines[heads[0] + 1:start]):
        if line.strip(" \t"):
            above.insert(0, line)
        elif above:
            break
    for word in re.findall(r"(?<![\w-])([A-Za-z]+|[0-9]+) runs\b", " ".join(above)):
        said = COUNT.get(word.lower(), int(word) if word.isdigit() else None)
        if said is not None:
            if said != len(rows):
                wrong.append(f"{name}: it says \"{word} runs\" above a table of {len(rows)}")
            break
    registers, seen = {}, set()
    for n, row in enumerate(rows, 1):
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        at = f"{name}, row {n} of the table under Status"
        if len(cells) != 3:
            wrong.append(f"{at}: it should have three cells: the run, the subject, and what the run showed; it has {len(cells)}")
            continue
        link = RUN_LINK.fullmatch(cells[0])
        if not link:
            wrong.append(f"{at}: its first cell should be one link, to `runs/<target>/<area>/<run>`, with the run's name in backticks as its words")
            continue
        words, run_path, target, area, run = link.groups()
        if {target, area, run} & {".", ".."} or not os.path.isdir(os.path.join(ROOT, run_path)):
            wrong.append(f"{at}: {run_path} is not there")
            continue
        if words != run:
            wrong.append(f"{at}: its link is named {words}, and leads to {run}")
            continue
        if run_path in seen:
            wrong.append(f"{at}: {run} is in the table twice")
        seen.add(run_path)
        if re.search(rf"[{SIGNS}]\s*[\d.]", cells[1]):
            wrong.append(f"{at}: its second cell holds a number with a sign; such numbers go in the last cell, where they are checked")
        notes = plain(" ".join(open(os.path.join(ROOT, run_path, note), encoding="utf-8", errors="replace").read()
                               for note in NOTES if os.path.isfile(os.path.join(ROOT, run_path, note))))
        if target not in registers:
            register = os.path.join(ROOT, "discs", target, "register.toml")
            if not os.path.isfile(register):
                wrong.append(f"{at}: discs/{target}/register.toml is not there, so no row of {target} can be held to it")
            try:
                found = tomllib.load(open(register, "rb")).get("comparison", [])
            except (OSError, ValueError):
                found = None  # where the file is there, the check of the register itself says so
            registers[target] = found if isinstance(found, list) else None
        entries = registers[target]
        shown = None if entries is None else [
            e for e in entries if isinstance(e, dict) and e.get("area") == area and e.get("outcome") == "shown"
            and e.get("way") == "for" and isinstance(e.get("runs"), list) and e["runs"][:1] == [run]
            and isinstance(e.get("says"), str) and isinstance(e.get("arms"), list)]
        for k, claim in enumerate(cells[2].split(";"), 1):
            part = at if ";" not in cells[2] else f"{at}, claim {k}"
            numbers = numbers_of(claim)
            if [plain(x) for x in NUMBER_LIKE.findall(claim)] != numbers:
                wrong.append(f"{part}: write each number with its sign and two decimals, as +0.26, and apart from other numbers")
                continue
            first = NUMBER.search(claim)
            if not first:
                wrong.append(f"{part}: it gives no number, as +0.26; if the finding's numbers are written another way now, change check_front")
                continue
            words = NUMBER.sub(" ", re.sub(r"`[^`]*`", " ", claim))
            if any(ch.isnumeric() for ch in words):
                wrong.append(f"{part}: outside its arms' names it holds a digit that is no part of a number written as +0.26")
                continue
            if len(numbers) != 1 and (len(numbers) != 3 or "{} ({} to {})".format(*numbers) not in plain(claim)):
                wrong.append(f"{part}: a claim holds one number, or one with its interval, as +0.26 (+0.08 to +0.44)")
                continue
            arms = re.findall(r"`([^`]+)`", claim)
            if arms != re.findall(r"`([^`]+)`", claim[:first.start()]) or len(arms) not in (0, 2):
                wrong.append(f"{part}: before its number it should name two arms in backticks, or none, and none after")
                continue
            for number in numbers:
                if not re.search(rf"(?<![\d.+-]){re.escape(number)}(?!\d|\.\d)", notes):
                    wrong.append(f"{part}: {number} is in no note of {run}")
            if shown is None or (k > 1 and not arms):
                continue
            if arms:
                fits = [e for e in shown if e["arms"] == arms]
                what = f"of {arms[0]} against {arms[1]}"
            else:
                fits = shown
                what = "and only one, since the row names no arms"
                if not shown:
                    wrong.append(f"{part}: discs/{target}/register.toml holds no comparison of {run} that is shown, for")
                    continue
                if len(shown) > 1:
                    wrong.append(f"{part}: {run} has {len(shown)} comparisons that are shown, for; name the two arms in backticks")
                    continue
            matching = [e for e in fits if numbers_of(e["says"])[:len(numbers)] == numbers]
            if not matching:
                wrong.append(f"{part}: discs/{target}/register.toml should hold a comparison of {run}, {what}, that is shown, for, "
                             f"with a `says` whose numbers begin {', '.join(numbers)}")
            elif not any(of_the_kind(e) for e in matching):
                wrong.append(f"{part}: its comparison is not of the kind the finding is about, {KIND}: in "
                             f"discs/{target}/register.toml {not_of_the_kind(matching[0])}")
    # The section is prose, a table and dated change notes. HTML, a block of code, a heading or a break, a quote,
    # a list, a link definition or a second table would hide words from a reader, or show them another way or under another
    # heading, and this check would have to read them as Markdown does; so they are refused. Other Markdown that
    # shows words another way is not, as the docstring says.
    section = lines[heads[0] + 1:end]
    for k, line in enumerate(section, heads[0] + 2):
        fault = unread_line(line)
        if not fault and DASHES.fullmatch(line) and not start < k <= start + len(table):
            fault = "a table's line of dashes outside the table"
        if fault:
            wrong.append(f"{name}, line {k}: `## Status` holds {fault}; the section is prose, a table and change notes, "
                         f"and this check reads its words as prose")
    joined, open_at = "\n".join(section), None
    for m in re.finditer(r"\*\(|\)\*", joined):
        k = heads[0] + 2 + joined.count("\n", 0, m.start())
        if m.group() == ")*":
            if open_at is not None:
                open_at = None
                continue
            fault = "a \")*\" that closes no change note"
        elif open_at is not None:
            fault = "a \"*(\" inside a change note"
        elif not NOTE_OPEN.match(joined, m.start()):
            fault = ("a \"*(\" that opens no change note; a change note begins \"*(Changed\", \"*(Added\", \"*(Corrected\" "
                     "or \"*(Written\" and then a date, as 2026-12-07")
        elif not real_date(NOTE_OPEN.match(joined, m.start()).group(1)):
            fault = f"a change note whose date, {NOTE_OPEN.match(joined, m.start()).group(1)}, is no date"
        else:
            open_at = k
            continue
        wrong.append(f"{name}, line {k}: under `## Status`, {fault}")
        break
    else:
        if open_at is not None:
            wrong.append(f"{name}, line {open_at}: under `## Status`, a change note that does not close with \")*\"")
    # Every comparison of that kind, whatever its rule answered, is named in the section: its two arms, as
    # "`a` against `b`", in a row of the table or a paragraph, with its run the last run named before them. A
    # comparison that is shown, for, is named in a row. The table's heading and line of dashes name nothing. A
    # dated change note names nothing: it may quote what was taken out. Notes are blanked in the whole section,
    # keeping its line breaks, so that one which runs across a blank line is blanked too.
    seen = CHANGE_NOTE.sub(lambda m: " " + "\n" * m.group().count("\n"), joined).split("\n")
    blocks, para = [], []
    for k, line in enumerate(seen, heads[0] + 1):
        if start <= k < start + len(table) or not line.strip():
            if para:
                blocks.append((flat(" ".join(para)), False))
                para = []
            if line.strip() and k >= start + 2:
                blocks.append((flat(line), True))
        else:
            para.append(line)
    if para:
        blocks.append((flat(" ".join(para)), False))
    asked = {}
    for register in sorted(glob.glob(os.path.join(ROOT, "discs", "*", "register.toml"))):
        try:
            found = tomllib.load(open(register, "rb")).get("comparison", [])
        except (OSError, ValueError):
            continue  # the check of the register itself says so
        for e in found if isinstance(found, list) else []:
            if isinstance(e, dict) and of_the_kind(e) and isinstance(e.get("runs"), list) and e["runs"] \
                    and isinstance(e.get("arms"), list) and len(e["arms"]) == 2 \
                    and all(isinstance(x, str) for x in e["runs"] + e["arms"]):
                answers = asked.setdefault((e["runs"][0], tuple(e["arms"])), [])
                answers.append(f"{e.get('outcome')}, {e.get('way')}" if e.get("way") else str(e.get("outcome")))
    for (run, arms), answers in asked.items():
        pair = f"`{arms[0]}` against `{arms[1]}`"
        named = [in_table for block, in_table in blocks for at in re.finditer(re.escape(pair), block)
                 if RUN_NAMED.findall(block[:at.start()])[-1:] == [run]]
        if not named:
            wrong.append(f"{name}: `## Status` should name {pair} of {run}, whose rule answered \"{'; '.join(answers)}\", with "
                         f"the run named before it and no other run between, in a row or a paragraph, outside a dated "
                         f"change note: it is of the kind the finding is about, {KIND}, by the register")
        elif "shown, for" in answers and not any(named):
            wrong.append(f"{name}: `## Status` names {pair} of {run} only outside the table, and its rule answered \"shown, "
                         f"for\": a comparison of the finding's kind that showed it is a row's claim")
    return wrong, len(rows)


MADE_NOTES = {
    "2026-01-01-one": "The rule says +0.30 (+0.10 to +0.50) | shown: passes more, and that is all it says.",
    "2026-01-02-two": "The rule says +0.10 (\u22120.05 to +0.25) | cannot tell, and that is all it says.",
    "2026-01-03-three": "The rule says +0.40 (+0.20 to +0.60) | shown: passes more, and +0.35 (+0.15 to +0.55) | shown: passes more.",
}
MADE_ENTRY = '[[comparison]]\narea = "a"\nversion = "1.0"\nmodel = "a made-up model"\nsetting = "one message"\n' \
    'gives = "{gives}"\ntexts = ["a/notes-1"]\nagainst = "{against}"\narms = ["{arm}", "{base}"]\n' \
    'measure = "{measure}"\noutcome = "{outcome}"\n{way}says = "{says}"\nruns = ["{run}"]\n\n'


def made_entry(run, says, outcome="shown", way="for", arm="notes", base="names", gives="the bare declarations and notes",
               against="the bare declarations alone", measure="pass rate: tries passed", texts=True):
    entry = MADE_ENTRY.format(run=run, says=says, outcome=outcome, way=f'way = "{way}"\n' if way else "", arm=arm,
                              base=base, gives=gives, against=against, measure=measure)
    return entry if texts else entry.replace('texts = ["a/notes-1"]\n', "")


MADE_REGISTER = (made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more")
                 + made_entry("2026-01-02-two", "+0.10 (\u22120.05 to +0.25) | cannot tell", outcome="cannot tell", way=None)
                 + made_entry("2026-01-03-three", "+0.40 (+0.20 to +0.60) | shown: passes more")
                 + made_entry("2026-01-03-three", "+0.35 (+0.15 to +0.55) | shown: passes more", base="types",
                              against="the declarations with the makers' comments"))
ROW_ONE = "| [`2026-01-01-one`](runs/made/a/2026-01-01-one) | a made-up model | `notes` against `names`: +0.30 (+0.10 to +0.50) |"
ROW_THREE = "| [`2026-01-03-three`](runs/made/a/2026-01-03-three) | a made-up model | `notes` against `names`: +0.40 (+0.20 to +0.60) |"
TWO = "In `2026-01-02-two`, `notes` against `names` gave +0.10 (\u22120.05 to +0.25): cannot tell."
NOTE = "*(Changed 2026-01-04 by a made-up writer: this said \"one run\".)*"


def made_front(rows=(ROW_ONE, ROW_THREE), after=(TWO, NOTE), heading="| Run | Subject | Claim |"):
    return "\n\n".join(["# Made", "## Status", "**A made-up finding.** The runs behind it:",
                         "\n".join([heading, "| --- | --- | --- |", *rows]), *after, "## After", "End."]) + "\n"


def made_register(**first):
    """MADE_REGISTER with the entry of 2026-01-01-one written as `first` says."""
    return MADE_REGISTER.replace(made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more"),
                                 made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more", **first))


# Each made-up front page and register: whether the check must pass it, what it is, and words the check must say of it.
# A front page may carry the register it is checked with; the others are checked with MADE_REGISTER.
FRONTS = [
    (True, made_front(), "the made-up page as it should be", ""),
    (True, made_front(rows=(ROW_ONE.replace(" | `notes`", " |  `notes`"), ROW_THREE)), "a row with two spaces in it", ""),
    (False, made_front(after=(NOTE,)), "a pair of the kind never named", "should name `notes` against `names` of 2026-01-02-two"),
    (False, made_front(after=(NOTE.replace("\"one run\"", TWO),)), "a pair named only in a change note", "should name `notes` against `names` of 2026-01-02-two"),
    (False, made_front(after=(NOTE.replace("\"one run\".)*", "\"one run\".\n\n" + TWO + ")*"),)),
     "a pair named only in a change note across a blank line", "should name `notes` against `names` of 2026-01-02-two"),
    (False, made_front(rows=(ROW_THREE,), heading="| Run, as `2026-01-01-one` | Subject | `notes` against `names` |"),
     "a pair that showed the gain named only in the table's heading", "should name `notes` against `names` of 2026-01-01-one"),
    (False, made_front(after=(NOTE,), heading="| Run, as `2026-01-02-two` | Subject | `notes` against `names` |"),
     "a pair named only in the table's heading", "should name `notes` against `names` of 2026-01-02-two"),
    (False, made_front(after=("<!-- " + TWO + " -->", NOTE)), "a pair named only in a comment", "holds a \"<\" that may open HTML"),
    (False, made_front(after=("<a title=\"" + TWO.replace("`", "&#96;") + "\"></a>" + TWO, NOTE)), "a line with an HTML tag",
     "holds a \"<\" that may open HTML"),
    (False, made_front(after=(TWO + " It reads `Map<K, V>`.", NOTE)), "a \"<\" in a code span", "holds a \"<\" that may open HTML"),
    (False, made_front(after=("```", TWO, "```", NOTE)), "a pair named only in a fenced block", "holds a fence"),
    (False, made_front(after=("- ```", "  " + TWO, "  ```", NOTE)), "a fence in a list item", "line 12: `## Status` holds a fence"),
    (False, made_front(after=("    " + TWO, NOTE)), "a pair named only in an indented block", "indented by four columns"),
    (False, made_front(after=("  \t" + TWO, NOTE)), "a line indented by spaces and a tab", "indented by four columns"),
    (True, made_front(after=("\u00a0" * 4 + TWO, NOTE)), "a line that begins with four no-break spaces", ""),
    (False, made_front(after=("> " + TWO, NOTE)), "a pair named only in a quote", "line 12: `## Status` holds a quote"),
    (False, made_front(after=(TWO + "\u2028", "> " + TWO, NOTE)), "a quote after a line that holds U+2028",
     "line 14: `## Status` holds a quote"),
    (False, made_front(after=("1. " + TWO, NOTE)), "a pair named only in a numbered list item", "holds a line that begins as a list item"),
    (False, made_front(after=("- " + TWO, NOTE)), "a pair named only in a bulleted list item", "holds a line that begins as a list item"),
    (False, made_front(after=(TWO, "Other\n=====", NOTE)), "a heading over a line of equals signs",
     "line 15: `## Status` holds a line that may be read as a heading"),
    (False, made_front(after=(TWO, "Other\n--", NOTE)), "a heading over a line of two dashes",
     "line 15: `## Status` holds a line that may be read as a heading"),
    (False, made_front(after=("x | y\n--- | ---\nx | y | " + TWO, NOTE)), "a second table, whose lines do not start with |",
     "line 13: `## Status` holds a table's line of dashes outside the table"),
    (True, made_front(after=(TWO + " It reads `a | b`.", NOTE)), "a \"|\" in a code span", ""),
    (False, made_front(after=("x |\n:--\ny | " + TWO, NOTE)), "a one-column table whose line of dashes holds no |",
     "line 13: `## Status` holds a table's line of dashes outside the table"),
    (False, made_front(after=("x | y\n:-|-:\nx | y | " + TWO, NOTE)), "a second table whose line of dashes has colons and single dashes",
     "line 13: `## Status` holds a table's line of dashes outside the table"),
    (False, made_front(heading="Runs: a | b\n| Run | Subject | Claim |"), "a table under a line of prose",
     "line 8: the table under `## Status` should have a blank line above it"),
    (False, made_front(heading="Runs: a | b\n\u00a0\n| Run | Subject | Claim |"), "a table under a line that holds only a no-break space",
     "line 9: the table under `## Status` should have a blank line above it"),
    (True, made_front().replace("## Status\n\n**A made-up finding.** The runs behind it:\n\n", "## Status\n"), "a table right under the heading", ""),
    (False, made_front(rows=(ROW_ONE, ROW_THREE, "\u00a0", "x | y | z")), "a row after a line that holds only a no-break space",
     "should start with `|`; this one does not"),
    (False, made_front(rows=(ROW_ONE, ROW_THREE, "\u3000", "x | y | z")), "a row after a line that holds only an ideographic space",
     "should start with `|`; this one does not"),
    (False, made_front().replace("The runs behind it:", "The five runs behind it:\n\u00a0\nThey are these:"),
     "a count of runs above a line that holds only a no-break space", "it says \"five runs\" above a table of 2"),
    (False, made_front(after=(TWO, "# Other", NOTE)), "a heading that begins with #", "holds a line that may be read as a heading"),
    (False, made_front(after=(TWO, "_ _ _", NOTE)), "a break of spaced marks", "holds a line that may be read as a heading"),
    (False, made_front(after=(TWO, "[note]: # \"" + TWO + "\"", NOTE)), "a link definition", "line 14: `## Status` holds \"]:\""),
    (False, made_front(after=(TWO, "[a\nnote]: # \"" + TWO + "\"", NOTE)), "a link definition whose label spans two lines",
     "line 15: `## Status` holds \"]:\""),
    (False, made_front(after=(TWO, "[a\\]note]: # \"" + TWO + "\"", NOTE)), "a link definition with an escaped bracket",
     "holds \"]:\""),
    (False, made_front(after=(TWO.replace("`2026-01-02-two`,", "`2026-01-02-two` and `2026-01-01-one`,"), NOTE)),
     "another run named between the pair and its run", "should name `notes` against `names` of 2026-01-02-two"),
    (False, made_front(rows=(ROW_THREE,), after=(TWO, "In `2026-01-01-one`, `notes` against `names` gave +0.30.", NOTE)),
     "a pair that showed the gain named only in a paragraph", "only outside the table"),
    (False, made_front(after=(TWO, "*(2026-01-04, by a made-up writer: this said \"one run\".)*")),
     "a change note that opens with a date", "opens no change note"),
    (False, made_front(after=(TWO, "*(Changed by a made-up writer: this said \"one run\".)*")),
     "a change note with no date", "opens no change note"),
    (False, made_front(after=(TWO, NOTE.replace("\"one run\"", "\"*(Added 2026-01-05 later.)*\""))),
     "a change note inside another", "inside a change note"),
    (False, made_front(after=(TWO + " *A made-up word (in brackets)* follows.", NOTE)), "a \")*\" that closes no change note",
     "closes no change note"),
    (False, made_front(after=(TWO, NOTE[:-2])), "a change note that does not close", "does not close"),
    (False, made_front(after=(TWO, NOTE.replace("2026-01-04", "2026-02-30"))), "a change note whose date is no date",
     "2026-02-30, is no date"),
    (False, made_front(rows=(ROW_ONE, ROW_THREE.replace("`names`: +0.40 (+0.20 to +0.60)", "`types`: +0.35 (+0.15 to +0.55)"))),
     "a row whose comparison is not of the finding's kind by its `against`", "its `against` is not the bare declarations alone"),
    (False, made_front(), "a row whose comparison is not of the finding's kind by its `texts`", "its `texts` is empty",
     made_register(texts=False)),
    (False, made_front(), "a row whose comparison is not of the finding's kind by its `gives`", "its `gives` does not begin",
     made_register(gives="the notes alone, with no declarations")),
    (False, made_front(), "a row whose comparison is not of the finding's kind by its `measure`", "its `measure` does not begin",
     made_register(measure="output tokens: before the first right call")),
    (False, made_front(), "a row whose comparison is set against another area's code", "of its own area",
     made_register(against="the bare type declarations of the b code")),
    (False, made_front(rows=(ROW_ONE.replace("+0.30", "+0.31"), ROW_THREE)), "a number in no note of its run", "+0.31 is in no note"),
]
REGISTERS = [
    (True, MADE_REGISTER, "the made-up register as it should be", ""),
    (False, made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more", gives="The bare declarations and notes"),
     "a `gives` with a capital letter", "its `gives` is in no form"),
    (False, made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more",
                       against="the same declarations with the comments removed"), "an `against` in an unknown form", "its `against` is in no form"),
    (False, made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more",
                       against="the bare declarations and nothing more"), "an `against` that gives nothing more", "its `against` is in no form"),
    (False, made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more",
                       against="the declarations with the makers' comments (the second round)"),
     "an `against` with words in the brackets for a size", "its `against` is in no form"),
    (False, made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more", measure="passing: tries passed"),
     "a `measure` in an unknown form", "its `measure` begins with none"),
    (False, made_entry("2026-01-01-one", "+0.30 (+0.10 to +0.50) | shown: passes more",
                       against="the bare type declarations of the b code"), "an `against` of another area's code", "names the b code"),
]


def selfcheck():
    """Try check_file and check_front on made-up registers and front pages, in a made-up repository."""
    import tempfile
    global ROOT
    old, failed = ROOT, 0
    with tempfile.TemporaryDirectory() as root:
        ROOT = root
        try:
            os.makedirs(os.path.join(root, "discs", "made", "a", "1.0", "items"))
            with open(os.path.join(root, "discs", "made", "a", "1.0", "items", "texts.toml"), "w") as out:
                out.write('[[text]]\nname = "notes-1"\n')
            for run, note in MADE_NOTES.items():
                for arm in ("notes", "names", "types"):
                    os.makedirs(os.path.join(root, "runs", "made", "a", run, "tries", arm))
                with open(os.path.join(root, "runs", "made", "a", run, "README.md"), "w", encoding="utf-8") as out:
                    out.write(note + "\n")
            register = os.path.join(root, "discs", "made", "register.toml")
            for must_pass, text, what, expect in REGISTERS:
                with open(register, "w", encoding="utf-8") as out:
                    out.write(text)
                found, _ = check_file(register, "made")
                ok = not found if must_pass else any(expect in line for line in found)
                failed += not ok
                print(f"{'ok  ' if ok else 'FAIL'} register, {what}: {'passes' if not found else found[0]}")
            front = os.path.join(root, "README.md")
            for must_pass, text, what, expect, *used in FRONTS:
                with open(register, "w", encoding="utf-8") as out:
                    out.write(used[0] if used else MADE_REGISTER)
                with open(front, "w", encoding="utf-8") as out:
                    out.write(text)
                found, _ = check_front(front)
                ok = not found if must_pass else any(expect in line for line in found)
                failed += not ok
                print(f"{'ok  ' if ok else 'FAIL'} front page, {what}: {'passes' if not found else found[0]}")
        finally:
            ROOT = old
    print(f"{len(REGISTERS) + len(FRONTS) - failed} of {len(REGISTERS) + len(FRONTS)} made-up cases as they must be")
    sys.exit(1 if failed else 0)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("selfcheck", help="try the checks on made-up registers and front pages")
    one = sub.add_parser("check")
    one.add_argument("files", nargs="*")
    one.add_argument("--target")
    one.add_argument("--front", help="a front page to check in place of README.md, such as a draft")
    args = parser.parse_args()
    if args.command == "selfcheck":
        selfcheck()
    if args.files and args.front is not None:
        sys.exit("register.py: --front goes with no FILE: the front page is held to the registers in discs/")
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
    if not args.files:
        found, rows = check_front(os.path.join(ROOT, FRONT) if args.front is None else os.path.abspath(args.front))
        wrong += found
    for line in wrong:
        print(f"WRONG {line}")
    front = "" if rows is None else f"; the front page's table, {rows} row{'' if rows == 1 else 's'}, each held to its run's notes and comparisons"
    print(f"{count} comparison{'' if count == 1 else 's'} in {len(pairs)} register{'' if len(pairs) == 1 else 's'}, each as it must be{front}" if not wrong else f"{len(wrong)} WRONG")
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
