#!/usr/bin/env python3
"""Each disc's scorebook: comparisons from its bouts, each with the bout's own words for what its rule answered. And its referee.

    register.py check [FILE ...] [--target NAME]
    register.py check --front FILE
    register.py selfcheck

With no file, it checks `discs/<target>/register.toml` for every disc, and that every disc with runs has
one. Files named on the line, such as drafts, need `--target` to say which disc they are for.

A scorebook is a list of `[[comparison]]` tables. Each is one comparison a bout made: one model, in one
setting, given something, against something else, on one area of the target at one version, and what
the bout's own rule answered. Its keys:

  area, version   where its katas are: `discs/<target>/<area>/<version>` must be there
  model           the student, as the bout's note names it
  setting         how it was asked: the harness, the form of the message, the effort
  gives           what the stance compared gives its student, in words
  texts           (where the stance gave a text built from techniques) the text's `<area>/<name>` in texts.toml
  against         what it was compared with, in words
  arms            the two stances as the bout names them: the one that gives, then the one it is set against
  measure         what the rule compared: "pass rate", or what was spent
  outcome         what the bout's own rule answered: "shown", "no difference" or "cannot tell"
  way             when shown: "for" if the difference favours what the stance gives, "against" if not. Also on
                  "no difference" when the rule's own answer names a direction smaller than the size that
                  matters, as "the first spends more, by less than half"
  says            the bout's own words for that answer, quoted exactly from its note
  runs            the bouts, by name, under `runs/<target>/<area>/`: the bout that asked the rule, and any
                  bout that holds one of the stances, when the two stances were sent in two bouts

The check stops at nothing and reports everything:
  - the scorebook holds `[[comparison]]` tables and nothing else, and no comparison twice;
  - each key is there and of its kind, and none is unknown; the area, version and runs are single words;
  - the area and version are there; each bout is there, and each stance is in one of them: under the bout's
    `tries/`, or a directory of the bout that holds tasks;
  - the quote is at least 20 characters, and in the note of one of the bouts (`README.md` or `STUDY.md`),
    with runs of spaces counted as one;
  - each text is of the comparison's area, and in its texts.toml.
With no file named it also checks the front page, `README.md`, where its Status names the runs behind a
finding in a table. A front page is written by hand, after the runs, and nothing else holds it to them.
`--front FILE` checks a draft in place of `README.md`. The page must be written in one form. A line, a row
or a number written another way fails, where this check can see it:
  - the page has one heading `## Status`, written so, with nothing after it. No other line in it may be shown
    as a heading that reads "Status": at any level, with any indent or closing marks, inside a quote, a
    list item or a footnote's definition, over a line of `=` or `-`, or in HTML. Its letters are read in
    their plain form and one case. Where it holds a mark that may hide letters, as a tag, a link, a
    character reference, an escape, math, an emoji or struck-out words, or a character outside ASCII, it is
    refused when its letters hold s, t, a, t, u and s in that order. Below the section, the lines of a block
    of code whose opening fence begins its line are not read, since GFM shows none of them as a heading. But
    from a fence after one to three spaces on, every line is read, since this check does not follow where
    that fence's block ends;
  - from its first line to the last line of that section, each line is of a kind that the grammar above
    check_front allows, and any other line is refused, with its number. Line 1 is "# " and a title. Above
    the heading come prose and empty lines; in the section, prose, empty lines and the one table. A line
    of prose has no white space at its ends. It begins with an ASCII letter or digit, or one of ` * _ ( [
    " ' + and the minus sign, and it is no list item, break, underline, fence or link definition. The words
    of prose, a title or a cell are printable ASCII and the minus sign, U+2212. They hold no "\\", "&", "<"
    or "$", and no word between colons, in a code span too, and no "~" outside a code span. Each code span
    opens and closes with one backtick, and its words begin and end with no space. Each bracket is part of
    a link written "[words](address)", with no white space, bracket or backtick in its address: so no
    image, footnote, reference link, link title, or link inside a link. The page below the section is not
    held to the grammar, but no line there may be a second heading;
  - the section holds one table, with an empty line or the heading above it. Every line from its first to
    the next empty line starts with `|`, and none has white space at its end. Its heading, its line of
    dashes and each row are written as "| a | b | c |", with one `|` at each end and one between cells:
    three cells, and none empty. Its line of dashes is "| --- | --- | --- |", with a colon at either end of
    a cell's dashes if you like. No run is in it twice;
  - a row's first cell is one link to `runs/<target>/<area>/<run>`, which is there, with the run's name
    in backticks as its words. Its second cell holds no number with a sign;
  - its last cell is one claim, or more with `;` between. A claim holds one number, as +0.26, or one
    with its interval, as "+0.26 (+0.08 to +0.44)". Every number has its sign and two decimals, and a
    claim holds no other digit outside backticks. Before the number a claim names two arms in
    backticks, or none, and it has no backticks after. A link's address in it is not read;
  - each number is in a note of the run, as a number of its own and not a part of a longer one;
  - the target has a register;
  - a claim that names two arms: a comparison of that run, of those arms in that order, is shown, for,
    and the numbers of its `says` begin with the claim's. "Of that run" means the run is the first in
    the comparison's `runs`;
  - a row's first claim, if it names no arms: the run has one comparison that is shown, for, and no
    more, and the numbers of its `says` begin with the claim's;
  - a later claim that names no arms, as "+0.39 carried", is held to the note alone;
  - where the paragraph right above the table counts the runs, as "Five runs", the table has that many rows.
    A paragraph between them that holds only change notes is passed over. Only the first such count is
    read, and only as a number up to ninety-nine in words, or digits, right before "runs", in any case:
    "five runs", "Five Runs", "twenty-one runs", "twenty one runs" or "21 runs". The words are read as a
    reader sees them: with change notes, a link's address, and the marks of emphasis, code and links taken
    out, and each run of white space made one space;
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
    "shown", for, is named in a row. The table's heading, its line of dashes and a link's address name
    nothing. One naming covers every comparison of the pair, on all tasks and on one kind of task;
  - each "*(" or "_(" in the section, and so each "**(", opens a change note that begins "*(Changed",
    "*(Added", "*(Corrected" or "*(Written", or the same with "_(", then white space and a real date, as
    2026-12-07. It closes in its paragraph, or its line of the table, with the ")" that closes its "(",
    and then the same mark: ")*" or ")_". So the brackets in it balance. It holds no other of these marks,
    and each ")*" or ")_" closes one. A "(Changed", "(Added", "(Corrected" or "(Written", white space and a
    real date, with no mark before it, opens a change note too, which closes with its ")". Since it has no
    mark to close with, the brackets of its paragraph balance. So a stray ")" in it, as "a)", is refused,
    unless another "(" balances it: one before the note that nothing before the note closes, or one later in
    the note. Marks and brackets in a code span are not read as these. A change note names nothing, and counts
    nothing, since it may quote words taken out. Of the change notes only the first fault is given.
The register check holds the words this reads. In an entry with `texts`, `gives`, `against` and `measure` must
each match a form this file knows (see GIVES_BESIDE, GIVES_IN_PLACE, ALONE, MORE, FULL and MEASURES), so a
wording outside them fails there. Most of these forms end in free words, and an entry is read as its form
says. So an entry of the kind worded in another known form is missed, as one whose `against` is "the bare
declarations and none of the notes". An arm built from items whose entry has no `texts` is missed. A
front page whose finding is of another kind fails until check_front learns that kind. Of a pair named
outside the table it checks only that it is named, not what the words around it say.
It cannot tell that a row's words are true, or that a claim with no arms is about the pair its words
describe. Where a run has several comparisons of the same two arms that are shown, for, as on all tasks
and on one kind of task, any of them satisfies a claim. It does not see a number in words. It reads the
words of emphasis, a code span or a link as words. "Fixed before it ran", above the table, is checked by
nothing here. A finding whose comparison is shown, against, or whose `says` gives no number of this form,
or whose runs are under `runs/_across`, cannot be in the table until check_front is changed.
Where the grammar holds, a renderer and this check may still part. These are the gaps that its reviews found,
as far as the specs and pandoc's reader go. Others likely remain, since this check reads Markdown by hand. No
spec defines GitHub's math, emoji or footnotes, so their rules follow GitHub's and pandoc's ways, and
cmark-gfm itself was not run. Below the section only a second heading is looked for. There a fence that a
renderer does not read as one, as in HTML, may hide from this check any line after it, to the page's end,
since every later fence may then be paired wrong. A change note that opens with neither "*(" nor "_(" is read
as the page's own words, unless it opens with "(", then "Changed", "Added", "Corrected" or "Written", white
space and a date. So an old count or a pair quoted in "(Changed on 2026-12-07 ...)", "(Updated 2026-12-07
...)", "(changed 2026-12-07 ...)", "*Changed 2026-12-07 ...*" or "**Changed 2026-12-07:** ..." is read as
current. A change note with no mark that holds a "(" it does not close ends at a later ")" of its paragraph,
as an "a)", where that leaves the paragraph's brackets balanced. The words up to that ")" are then not read.
And a stray ")" in a change note with no mark, as an "a)", leaves the paragraph's brackets balanced where
another "(" balances it: one before the note that is still open, or one later in the note, as in "(Changed
2026-12-07: a) a row went; this said X (see below.)". The note then ends at that ")", and the words after it
are read as the page's own: a pair quoted there counts as named, and an old count is read. Honest words set
their brackets the same way: a note set inside brackets, as "(see the new row (Added 2026-12-07 by ...))", or
a note that the page's own words in brackets follow, as "(Added 2026-12-07 by ...) The runs (below) are
these:". So no rule on brackets alone can tell them apart. Only the paragraph right above the table is read
for a count of runs, past any paragraph of change notes alone, and in it only the first count. So a later
count in it may be wrong unseen, as may a count in another paragraph of the section, above the table or below
it, or a count of rows, as "the table's five rows". Nor is a count in another form read: with a word between
its number and "runs", as "five independent runs"; joined to "run" by a dash, as "a five-run study"; of one
run, as "one run"; or with no number, as "both runs". Reading these would refuse honest words, as "two or more
independent runs" and "One try, or one run, is data." in AGENTS.md.
To fail closed, this check also refuses honest forms that render as written. These are the ones that its
reviews found; others likely remain. Reword them, or teach the grammar the new kind, with its reason: a "\\",
"&", "<", "$" or a time as 14:05:00, in a code span too, as in "A & B" or `a && b`; a "~" outside a code span,
as in "about ~5"; a character outside printable ASCII but the minus sign, as a tab, the "\u00e9" of
"caf\u00e9", a curly quote or a dash; a line that begins with another mark, or with a number and "." or ")"
where that may open a list; white space at the start or the end of a line, and a line of only no-break spaces;
a "#" in the title; a link or a code span written another way; italic or bold words that begin or end with a
bracket, as "*(see below)*", "_the runs (above)_" or "**the runs (see below)**"; a dated note in a form that
AGENTS.md or a run's note writes, and this check does not read, as "*(The last sentence was added 2026-12-06
by ...)*" or "*(On 2026-12-01, ...)*": write it "*(Added 2026-12-06 by ...)*"; a change note whose brackets do
not balance, one with no mark in a paragraph whose brackets do not balance, as in "(Changed 2026-12-07: a) a
row went; b) ...)", one that runs over an empty line, and one that quotes italic words with a bracket, as
"_(above)_"; above the table, a number right before "runs" that comes first and is not the count, as in "the
two runs of 2026-11-15 used other tasks"; and, below the section, a heading with a link, a tag, a character
reference, a "\\", a "$", a word between colons, two "~" or a character outside ASCII, whose letters hold s,
t, a, t, u and s in order, as "## Setup and [tasks](x) used"; and such a line, or one whose letters are
"status" at any level, as "# Status" or "## Status", where GFM shows no heading: in HTML, or in a block of
code that is indented, or whose fence is indented or follows the mark of a quote or a list item, as the
comments "# the status of ~/a and ~/b" and, after a list item's fence, "# keep the status of each run in
$OUT", or in any block of code below a fence after one to three spaces, as a list item's fence may be, even
when the block's own fence begins its line.
`selfcheck` tries both checks on made-up registers and front pages. Some must pass, as honest edits do: a new
row, a new change note, a link, a "|" or brackets in a code span, a minus sign, a run of spaces, lines that
begin with a sign, a line that goes on a paragraph with "78.", or with "1." or "+" alone, a change note that
fills a line, an old count quoted in a change note with "*", "_" or no mark, a change note on a line of its
own, one with brackets in it, one with no mark whose brackets balance, one with no mark set inside brackets,
one wrapped between its word and its date, a count in capitals, a count with a word between its number and
"runs", which is not read, so that a wrong one passes, a wrong count in an earlier paragraph, which is not
read either, a date or a number in the sentence before "runs", numbers near "run" or "runs" that are no count,
as the words of AGENTS.md, and, below the section, a heading with struck-out words, one with a lone "~", and
blocks of code fenced at a line's start that hold "## Status", "<h2>Status</h2>", a comment whose letters hold
"status", "Status" over the closing fence and a line of "-", and "## Status" after a line of three "~" in a
block fenced with four. Each of the others holds a fault, and the check must name it. They try the grammar,
kind by kind: the title, the characters, code spans, brackets and links; list items; the table's form, its
cells and the ends of its lines; a second heading, and the fences of a block of code below the section, as
fences after one to four spaces; the count of runs, in the forms it reads, and the paragraph it is read in;
the change notes, and the brackets of a paragraph that holds one with no mark; the naming of pairs; each part
of the kind; the forms of an entry with `texts`; and a number in no note of its run. Some are stricter than
any renderer known here needs, and say so. They do not try a row's cells written another way within the
table's form: its first cell, a number with a sign in its second, a claim's numbers written another way, a
claim whose comparison is not in the register, a run twice or not there, or a register not there. Nor do they
try a claim with no arms whose run has no comparison, or several, shown, for. And some parts of a rule have no
case of their own, so that a change to one alone leaves selfcheck passing. Among them: a "(" that nothing
closes, in a paragraph with a change note with no mark, is refused; a fence after a tab closes no block; a
fence after four spaces does not end the walk below the section; and a word over nine after a word for tens,
as "twenty twelve runs", is no count.
(Added 2026-12-06 by Claude Fable 5.2, at the maintainer's ask, and made strict after a review. The kind,
the naming of every comparison of it, the forms of an entry with `texts`, the refusals in the section and
`selfcheck` added 2026-12-07 by Claude Opus 5.5: a review found a run of that kind that the section had
never named, and a row of another kind in the table, and two more found ways around the first form of
these checks. This said that it cannot tell that a comparison is of the kind the table's heading names.
Changed 2026-12-08 by Claude Opus 5.5, after a review found six more places where this check read the page
otherwise than a renderer. The check of the section's lines had refused each bad form as a review found it.
Now a grammar allows a few kinds of line, from the page's first line to the end of the section, and refuses
the rest. This said that the section's words were read as prose and not as a viewer sees them, so that a
link's address or title could name a pair, and that a table written as HTML was not seen. Changed again that
day by Claude Opus 5.5, after a review of the grammar: the words are printable ASCII and the minus sign; code
spans, brackets and strikethrough are held for each paragraph; a second heading is found by its letters in
order; and the count skips change notes. This said that a pair named in struck-out words is named, and that
the check does not tell a letter from one of another script that looks the same, or see a mark drawn over a
letter. Changed again that day by Claude Opus 5.5, after an attack on the grammar and a review of the fix: a
change note may be written with "_" or with no mark, and it closes in its paragraph where its brackets close;
the count is read in any case, and up to ninety-nine in words; a heading in a footnote's definition, or with
two "~", is found; and a number other than 1 may begin a line that goes on a paragraph. This said that a
change note closes with ")*" before the next opens, and the count was read only as a word up to twenty, or
digits, and then "runs" in lower case. It named fewer gaps, and fewer of the honest forms refused. Changed
again that day by Claude Opus 5.5, after a review of that change: below the section a block of code fenced
at a line's start is not read; a change note with no mark needs its paragraph's brackets to balance; the
count is read past a paragraph of change notes alone, and in "twenty one runs"; and "1." or "+" alone may go
on a paragraph. This said that a "~" in a code span is refused, and that the first count above the table is
read, where only the paragraph right above it was. It named fewer gaps, and fewer of the honest forms
refused. Changed again that day by Claude Opus 5.5, after a review of that change: below the section, a
fence after one to three spaces ends the walk over blocks of code, and every line from it on is read. This
said that a stray ")" in a change note with no mark is refused, wherever the note stands. Changed again that
day by Claude Opus 5.5, after a review of that change, in words and `selfcheck` only: it names more of the
honest forms refused and of the gaps, and says that others likely remain. This said that check_front refuses
no honest page but the forms named here, and names each gap; that only a "(" before a change note with no mark
balances a stray ")" in it; and that a fence in HTML hides lines only up to the next fence.)

It exits with 1 when anything is wrong. It cannot tell that a quote answers this pair and not another of
the same run, that `outcome` and `way` follow from the quote, that the arms are the right way round, that a
later line of the note took the quote back, or that a text is the one the arm handed; a reader does that. Written 2026-12-03 by Claude Opus 5.5,
for issue #6, and mended that day after a review. The same day `[[need]]` was renamed `[[comparison]]`, since a comparison and
its answer do not say what a model needs.
"""
import argparse
import datetime
import glob
import html
import os
import re
import string
import sys
import tomllib
import unicodedata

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
    """A stance of a box bout is under its `tries/`; a stance of an earlier bout is a directory that holds tasks."""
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
# A dated change note under Status: it may quote words taken out, so it names nothing, and counts nothing. It opens
# with "*(" or "_(", and closes with the ")" that closes that "(", and then the same mark. Both marks show the note
# in italics (CM 6.2). A note may also be written with no mark, as "(Changed 2026-12-07 ...)". It is read the same
# way, and closes with its ")". The brackets of its paragraph must balance, since it has no mark to close with.
NOTE_MARKS = re.compile(r"[*_]\(|\)[*_]")
NOTE_WORD = r"\((?:Changed|Added|Corrected|Written)\s+(\d{4}-\d\d-\d\d)\b"
NOTE_OPEN = re.compile(r"([*_]?)" + NOTE_WORD)
# Where a change note opens or closes: the marks above, or a "(" that opens a note with no mark.
NOTE_PLACES = re.compile(r"[*_]\(|\)[*_]|(?=" + NOTE_WORD + ")")
# The words for tens, as in "thirty runs" or "twenty-one runs", each with its count of tens.
TENS = {w: n for n, w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split(), 2)}
# A count of runs as this check reads it: a word for a number, or digits, then one space and "runs", in any case. A
# word for tens may have a word for ones after it, with a dash or a space, as "twenty-one runs" or "twenty one runs".
COUNT_OF_RUNS = re.compile(r"(?<![\w-])((?:" + "|".join(TENS) + r")[- ][a-z]+|[a-z]+(?:-[a-z]+)?|[0-9]+) runs\b", re.I)

# What check_front lets the front page hold, from its first line to the last line of `## Status`. A line of no
# kind here is refused, with its number. Each kind is one whose reading the specs state: CommonMark 0.31.2 ("CM")
# and, for tables and strikethrough, the GFM spec 0.29. GitHub renders with cmark-gfm, which adds footnotes, and it
# shows math and emoji. Where a reading below was run, it was run with pandoc 3.1.3's gfm reader, on 2026-12-08. So
# a renderer and this check should part only where the check refuses, save for the gaps the docstring names, and
# likely others that no review has found.
#   - An empty line. CM 2.1 calls a line of spaces and tabs blank too. Such a line is refused, so that what ends a
#     paragraph or a table is plain to see.
#   - Line 1: "# " and a title, an ATX heading of level 1 (CM 4.2). The title holds no "#", since a closing run of
#     them is not shown. Its words follow the rules for words and for marks below.
#   - The one heading "## Status", exactly, with nothing after it (CM 4.2). An ATX heading may interrupt a
#     paragraph, and no line above it can open a quote, a list, a block of code or HTML. So it is read as a heading.
#   - A line of prose: a line of a paragraph (CM 4.8), which may go on from the line above.
#       - It begins with an ASCII letter or digit, or one of ` * _ ( [ " ' + and the minus sign, U+2212. Every block
#         but a paragraph begins, after up to three spaces, with "*", "-" or "_" (a break, CM 4.1), "#" (CM 4.2), "="
#         or "-" (a heading's underline, CM 4.3), "`" or "~" (a fence, CM 4.5), "<" (HTML, CM 4.6), "[" (a link
#         definition, CM 4.7), ">" (a quote, CM 5.1), "-", "+", "*" or a digit (a list item, CM 5.2), or "|", ":" or
#         "-" (a table's line of dashes, GFM 4.10). The rules below hold "*", "_", "`", "[", "+" and digits.
#       - No white space at its start or its end. Four spaces may open a block of code (CM 4.4), and two at the
#         end break the line (CM 6.7).
#       - Not a list item: "*" or "+" and then a space or the end, or up to nine digits, "." or ")", and then a
#         space or the end (CM 5.2). Inside a paragraph a list opens only with the number 1, and not with an item
#         that holds nothing after its mark (CM 5.2). So on a line that goes on a paragraph other digits are allowed,
#         and so is a mark alone, as "1." or "+" (pandoc's gfm reader, run). A hard wrap may put them there.
#       - Not a line of only "*", "-", "_", "=" and spaces, which may be a break or an underline (CM 4.1, 4.3).
#       - No "```" or "~~~", which open a fence at a line's start (CM 4.5). They are refused anywhere.
#       - No "]:", as a link definition has (CM 4.7), and a footnote's.
#       - Its words follow the rules for words below, and its paragraph the rules for marks.
#   - In the Status section only, the lines of its one table (GFM 4.10), with an empty line or the heading above it.
#     Pandoc reads a table under a line of prose as prose (run). By a reading of cmark-gfm's source, not run, recent
#     versions keep that line as a paragraph and take the table's own first line as its heading.
#       - Each is written "| a | b | c |": one "|" at each end and one between cells, and no white space after the
#         last. GFM takes one "|" off each end, and splits the cells at every other "|" that is not escaped, in a
#         code span too. With no "\" in the table, every "|" is a border.
#       - The heading and each row have three cells, and none is empty. GFM reads no table when the heading has
#         more or fewer cells than the line of dashes (run). It drops a row's cells past those (run).
#       - The line of dashes is "| --- | --- | --- |": three or more "-" in each cell, with a ":" at either end if
#         you like, and one space on each side.
#       - Each cell's words follow the rules for words and for marks below.
#       - The table ends at an empty line, and every line until then starts with "|". GFM reads a line after the
#         rows that opens no other block as one more row.
#   The rules for words, in prose, a title or a cell:
#       - Printable ASCII, and the minus sign, U+2212, which the runs' notes write. No other character: no tab, no
#         white space but the plain space, no control or format character, no mark drawn over a letter, no letter
#         or digit of another script or width, and nothing that shows as a blank. CM counts a tab to the next stop
#         of four columns (CM 2.2). It takes U+00A0 neither as indent nor as blank (CM 2.1), where Python's strip()
#         and \s take it as white space (run: a line of U+00A0 goes on a paragraph). A format character, a joiner
#         or a filler shows nothing, and a letter of another script may look like an ASCII one.
#       - No "\": an escape (CM 2.4), or at a line's end a break (CM 6.7).
#       - No "&": a character reference (CM 2.5), as "&#32;" for a space.
#       - No "<": raw HTML (CM 6.6) or an autolink (CM 6.5).
#       - No "$", and no word between colons, as ":five:". GitHub shows words between dollar signs as math, and
#         ":five:" as an emoji. GFM does not define them, and pandoc's gfm reader shows both (run). They are refused
#         in a code span too, since no spec says how GitHub finds them.
#   The rules for marks, in a paragraph, which may run over several lines, a title or a cell. A code span binds more
#   tightly than a link or emphasis (CM 6.1, 6.3), so the marks below are looked for outside code spans.
#       - A code span opens and closes with one backtick, so no two stand together, and a paragraph or a cell holds
#         an even number. Then each backtick closes the code span that the one before it opened (CM 6.1).
#       - No code span's words begin or end with a space. CM makes a line's end in a code span a space, and takes
#         one space off each end when both are there (CM 6.1). So "` a `" shows as "`a`" does.
#       - No "~": GFM strikes out the words between one or two tildes (GFM 6.5).
#       - No image, "![" (CM 6.4), no footnote, "[^", and no reference link, "][" (CM 6.3). A reader does not see
#         an image's words, a footnote's label or a reference link's label (run).
#       - Each "[" and "]" is part of a link written "[words](address)", with no bracket in its words and no white
#         space, bracket or backtick in its address (CM 6.3). So no link has a title, which a reader sees only on
#         hover, no link is inside another, and no "](" outside a link hides words. A reader does not see an
#         address, and this check reads a link's words and not its address.
#   Emphasis, a code span or a link may show these words another way, but they are the same words, and the check
#   reads them as words. A run of spaces inside a line or a cell is shown as one space, and read as one.
PROSE_FIRST = frozenset(string.ascii_letters + string.digits + "`*_([\"'+\u2212")
# Besides printable ASCII, the characters the words here may hold: the minus sign, which the runs' notes write.
OTHER_CHARACTERS = "\u2212"
WORD_FAULTS = (
    (r"<", "a \"<\", which may open HTML or a link; each \"<\" is refused"),
    (r"&", "an \"&\", which may begin a character reference, as \"&#32;\" for a space"),
    (r"\\", "a \"\\\", which may escape a mark, or break the line"),
    (r"\$", "a \"$\", which GitHub may read as the start or the end of math; write the words another way"),
    (r":[A-Za-z0-9_+-]+:", "a word between colons, which GitHub may show as an emoji; write the words another way, "
                           "as with a space after a colon"),
)
# The rules for marks, looked for outside code spans.
MARK_FAULTS = (
    (r"~", "a \"~\", which may strike words out"),
    (r"!\[", "an image, whose words a reader does not see"),
    (r"\[\^", "a footnote, which GitHub shows as a number, with its words elsewhere"),
    (r"\]\[", "a reference link, whose label a reader does not see"),
    (r"\]\((?![^\s()]*\))", "a link whose address holds white space or a bracket, as one with a title does; "
                             "a reader does not see a title"),
)
# A link as the grammar allows it. Its group is the address, which a reader does not see.
LINK = re.compile(r"\[[^\[\]]*\]\(([^\s()\[\]]*)\)")
# The table's line of dashes, as the grammar allows it.
DASH_LINE = re.compile(r"\|(?: :?-{3,}:? \|){3}")
# A line that cmark-gfm may read as a table's line of dashes. It only names the fault of a line of prose that
# is one. The grammar refuses such a line anyway, since it begins with "|", ":", "-", a space, a tab, "\v" or
# "\f". cmark-gfm counts "\v" and "\f" as white space in it, by a reading of its source, not run; the grammar
# refuses both as control characters.
DASHES = re.compile(r"[ \t]*\|?[ \t\v\f]*:?-+:?[ \t\v\f]*(?:\|[ \t\v\f]*:?-+:?[ \t\v\f]*)*\|?[ \t\v\f]*")
# The mark of a quote, a list item or a footnote's definition, at a line's start. Each opens a block that may hold
# a heading. GitHub reads the rest of a footnote's first line as blocks, as in a list item (pandoc's gfm reader,
# run; cmark-gfm, by a reading of its source, not run).
OPENS = re.compile(r"\s*(?:>|[-+*](?=\s)|\d{1,9}[.)](?=\s)|\[\^(?:\\.|[^\]\\])+\]:)")
# In a heading, a mark that may hide letters: HTML, a link's label or address, a footnote, a character reference, an
# escape, math or an emoji. Or a character outside ASCII, which may show nothing or look like an ASCII letter.
# Struck-out words need a "~" at each end (GFM 6.5), so may_read_status counts "~" as such a mark only when there are
# two. One "~", as in "about ~5", strikes nothing out.
HIDES = re.compile(r"[<\[\]&\\$]|:[A-Za-z0-9_+-]+:|[^\x00-\x7f]")


def words_fault(words):
    """What in the words of a line of prose, a title or a cell a reader may see otherwise than this check reads it, by
    the rules for words above, or None."""
    for ch in words:
        if not (" " <= ch <= "~" or ch in OTHER_CHARACTERS):
            kind = unicodedata.category(ch)
            what = unicodedata.name(ch, "").lower() or {"Cc": "a control character", "Co": "for private use"}.get(kind, "unassigned")
            return (f"the character U+{ord(ch):04X} ({what}); the words here are printable ASCII and the minus sign, "
                    f"U+2212, so that each is shown as this check reads it")
    if re.search(r"<[A-Za-z/!?]", words):
        return "a \"<\" that may open HTML"
    return next((fault for mark, fault in WORD_FAULTS if re.search(mark, words)), None)


def code_spans(text):
    """Each code span in the text, as the places of its two backticks. Where no two backticks stand together, each one
    closes the code span that the one before it opened (CM 6.1)."""
    ticks = [m.start() for m in re.finditer("`", text)]
    return list(zip(ticks[::2], ticks[1::2]))


def skeleton(text):
    """The text with each code span's words, but a line's end, made "x", so that a mark in a code span is not read as
    a mark (CM 6.1). It is as long as the text, and has its lines."""
    out = list(text)
    for a, b in code_spans(text):
        out[a + 1:b] = ["\n" if ch == "\n" else "x" for ch in text[a + 1:b]]
    return "".join(out)


def marks_fault(text):
    """Where and what in a paragraph, a title or a cell a reader may see otherwise than this check reads it, by the
    rules for marks above, as (place in the text, fault), or None."""
    if "``" in text:
        return text.index("``"), "two backticks together; here a code span opens and closes with one"
    if text.count("`") % 2:
        return text.rindex("`"), "a backtick that opens no code span, since its paragraph or cell holds an odd number"
    for a, b in code_spans(text):
        words = text[a + 1:b].replace("\n", " ")
        if words != words.strip(" "):
            return a, "a code span whose words begin or end with a space, which a renderer may take off"
    marks = skeleton(text)
    for mark, fault in MARK_FAULTS:
        if found := re.search(mark, marks):
            return found.start(), fault
    for link in LINK.finditer(marks):
        if "`" in link.group(1):
            return link.start(), "a link whose address holds a backtick"
    if found := re.search(r"[\[\]]", LINK.sub(lambda link: " " * len(link.group()), marks)):
        return found.start(), "a \"[\" or \"]\" that is no part of a link written \"[words](address)\""
    return None


def cell_fault(words):
    """What in the words of a title or a cell is against the rules for words or for marks, or None."""
    found = marks_fault(words)
    return words_fault(words) or (found[1] if found else None)


def without_addresses(text):
    """The text as a reader sees it where a link is: "[words](address)" is read "[words]"."""
    out, at = [], 0
    for link in LINK.finditer(skeleton(text)):
        out.append(text[at:link.start(1) - 1])
        at = link.end()
    return "".join(out) + text[at:]


def prose_fault(line, goes_on=False):
    """Why a line is not a line of prose by the grammar above, or None. `goes_on` says that the line goes on a
    paragraph from the line above. The forms an earlier check refused one by one come first, so that their words stay.
    The rules for marks are held for the whole paragraph, in check_front."""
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
    item = re.match(r" {0,3}(?:[-*+]|(\d{1,9})[.)])(?:[ \t]|$)", line)
    if item and not (goes_on and (item.group(1) and int(item.group(1)) != 1 or item.end() == len(line))):
        return "a line that begins as a list item"
    if DASHES.fullmatch(line):
        return "a table's line of dashes outside the table"
    fault = words_fault(line)
    if fault:
        return fault
    if line != line.strip(" "):
        return "white space at its start or its end"
    if line[0] not in PROSE_FIRST:
        return (f"a line that begins with \"{line[0]}\"; a line of prose here begins with an ASCII letter or digit, or with "
                f"one of ` * _ ( [ \" ' + and the minus sign")
    if re.fullmatch(r"[-*_= ]+", line):
        return "a line of marks alone, which may be read as a break or a heading's underline"
    return None


def title_fault(line):
    """Why the page's first line is not "# " and a title, or None."""
    title = line[2:] if line.startswith("# ") else ""
    if not title or title != title.strip(" ") or "#" in title:
        return "the page should begin with its title, as \"# Kung Fu\": \"# \" and words with no \"#\""
    fault = cell_fault(title)
    return f"its title holds {fault}" if fault else None


def table_cells(line):
    """The cells of a line of the table, as GFM splits them when no "|" is escaped: one "|" taken off each end, and
    the rest split at each "|". Each run of spaces is made one, and the spaces at a cell's ends are taken off. None
    when the line does not start and end with "|"."""
    if len(line) < 2 or not (line.startswith("|") and line.endswith("|")):
        return None
    return [re.sub(" +", " ", cell).strip(" ") for cell in line[1:-1].split("|")]


def words_shown(text):
    """Words as a reader sees them: with a link's address, and the marks of emphasis, code and links, taken out, and
    each run of white space made one space."""
    return re.sub(r"\s+", " ", re.sub(r"[*_~`\[\]]", "", without_addresses(text)))


def bare(line):
    """A line's words, with the marks of the quotes, list items and footnotes' definitions it opens taken off."""
    while m := OPENS.match(line):
        line = line[m.end():]
    return line.strip()


def may_read_status(words):
    """Whether a heading of these words may read "Status". Character references are read (CM 2.5), each letter is put
    in its plain form (NFKC) and in one case, and all but letters are taken out. The heading may read "Status" when
    those letters are "status". Where the words hold a mark that may hide letters, two "~" or a character outside
    ASCII, it may when they hold s, t, a, t, u and s in that order, a letter outside ASCII standing for any one."""
    text = unicodedata.normalize("NFKC", html.unescape(words)).casefold()
    letters = [ch for ch in text if ch.isalpha()]
    if "".join(letters) == "status":
        return True
    if not HIDES.search(words) and words.count("~") < 2:
        return False
    wanted = "status"
    for ch in letters:
        if wanted and (ch == wanted[0] or not ch.isascii()):
            wanted = wanted[1:]
    return not wanted


def fenced(lines, start):
    """The lines, by index from `start` on, of each block of code whose opening fence begins its line, the fences
    too. The fence is three or more backticks with no backtick after them, or three or more tildes. The block closes
    at a line of up to three spaces, the same mark as many times or more, and then only spaces and tabs, or at the
    page's end (CM 4.5). A fence after the mark of a quote or a list item, or after four spaces or more, opens no block
    here. It may be in a quote or a list item, where a block of code ends when they end, and this check does not follow
    those. Outside a block, a fence after one to three spaces ends the walk: no line from it on is in the lines
    returned. Such a fence may be in a list item too. But at the top level it opens a block that a fence at a line's
    start may close (CM 4.5). Read on, the walk would take that closing fence for an opening one, and pass over the
    lines after it, which GFM shows."""
    found, fence = set(), None
    for n in range(start, len(lines)):
        if fence:
            found.add(n)
            if re.fullmatch(" {0,3}" + re.escape(fence[0]) + "{" + str(len(fence)) + r",}[ \t]*", lines[n]):
                fence = None
        elif re.match(r" {1,3}(?:`{3,}(?!.*`)|~{3,})", lines[n]):
            break
        elif opened := re.match(r"`{3,}(?!.*`)|~{3,}", lines[n]):
            fence = opened.group()
            found.add(n)
    return found


def status_headings(lines, code=frozenset()):
    """The lines, by index, that GFM may show as a heading that reads "Status", other than one written "## Status".
    That is a heading at any level, with any indent and closing marks (CM 4.2), inside a quote, a list item (CM 5.1,
    5.2) or a footnote's definition, over a line of "=" or "-" (CM 4.3), or in HTML, read by may_read_status. The
    lines in `code` are blocks of code, and are not read. It finds more than GFM shows, as such a line in another block
    of code or in HTML, and refuses them too."""
    found = set()
    atx = re.compile(r"#{1,6}(?:\s|$)")
    for n, line in enumerate(lines):
        if n in code:
            continue
        words = bare(line)
        if line != "## Status" and atx.match(words) and may_read_status(words):
            found.add(n)
        if re.fullmatch(r"=+|-+", words):
            for k in range(n - 1, -1, -1):
                if k in code or not bare(lines[k]) or atx.match(bare(lines[k])):
                    break
                if may_read_status(" ".join(bare(above) for above in lines[k:n])):
                    found.add(k)
                    break
    text = "\n".join(lines)
    for m in re.finditer(r"<h[1-6]\b.*?(?:</h[1-6]\s*>|(?=<h[1-6]\b)|\Z)", text, re.I | re.S):
        if may_read_status(m.group()) and text.count("\n", 0, m.start()) not in code:
            found.add(text.count("\n", 0, m.start()))
    return found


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
    """A stance given notes or other texts built from techniques beside the bare declarations, compared by pass rate."""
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


def balanced(text):
    """Whether each ")" in the text closes a "(" before it, and each "(" is closed."""
    depth = 0
    for ch in text:
        depth += {"(": 1, ")": -1}.get(ch, 0)
        if depth < 0:
            return False
    return not depth


def change_notes(marks):
    """The change notes of one paragraph, or of one line of the table, given with its code spans made "x". Returns
    each note's start and end, and the place and the fault of the first mark that is not part of a note written as
    one, or None. A note opens with "*(", "_(" or a "(" with no mark, then a word and a real date. It closes with the
    ")" that closes its "(", and then the same mark, if it has one. It holds no other "*(", "_(", ")*" or ")_". So it
    ends where a reader sees its brackets end, and in its paragraph, since emphasis does not run past a paragraph
    (CM 6.2). A note with no mark has no mark to close with, so its paragraph's brackets must balance. Then a stray
    ")" in it, as in "a)", which would end it before a reader sees it end, is refused, unless another "(" balances
    it: one before the note that nothing before the note closes, or one later in the note, as in "(Changed ...: a)
    this said X (see below.)". The note then ends at that ")". Its brackets are not held to balance from its "(" on,
    since that would refuse a note set inside brackets, as "(see the row (Added ...))", and would still not refuse a
    stray ")" that a "(" later in the note balances."""
    notes, at = [], 0
    while m := NOTE_PLACES.search(marks, at):
        if m.group().startswith(")"):
            return notes, (m.start(), f"a \"{m.group()}\" that closes no change note")
        opened = NOTE_OPEN.match(marks, m.start())
        if not opened:
            return notes, (m.start(), f"a \"{m.group()}\" that opens no change note; a change note begins \"*(Changed\", "
                                      f"\"*(Added\", \"*(Corrected\" or \"*(Written\" and then a date, as 2026-12-07, "
                                      f"or the same with \"_(\"")
        if not real_date(opened.group(2)):
            return notes, (m.start(), f"a change note whose date, {opened.group(2)}, is no date")
        mark = opened.group(1)
        depth = 0
        for close in range(m.start() + len(mark), len(marks)):
            depth += {"(": 1, ")": -1}.get(marks[close], 0)
            if not depth:
                break
        else:
            return notes, (m.start(), "a change note that does not close in its paragraph: no \")\" there closes its \"(\"")
        if marks[close + 1:close + 1 + len(mark)] != mark:
            return notes, (m.start(), f"a change note that does not close with \"){mark}\" where its brackets close; a "
                                      f"reader sees the note end at that \")\"")
        if not mark and not balanced(marks):
            return notes, (m.start(), "a change note with no \"*\" or \"_\" in a paragraph whose brackets do not "
                                      "balance, so that a reader may see it end at another \")\"; write \"(a)\" for "
                                      "\"a)\"")
        inner = NOTE_MARKS.search(marks, m.start() + len(mark) + 1, close)
        if inner:
            return notes, (inner.start(), f"a \"{inner.group()}\" inside a change note")
        notes.append((m.start(), close + 1 + len(mark)))
        at = close + 1 + len(mark)
    return notes, None


def number_of(word):
    """The number words or digits stand for, as "5", "five", "Twenty-one", "twenty one" or "thirty", up to
    ninety-nine in words; or None."""
    word = word.lower()
    if word.isdigit():
        return int(word)
    tens, _, ones = word.replace(" ", "-").partition("-")
    if tens in TENS and (not ones or ones in COUNT and COUNT[ones] < 10):
        return TENS[tens] * 10 + COUNT.get(ones, 0)
    return None if ones else COUNT.get(word)


def counts_of_runs(words):
    """Each count of runs in a paragraph's words, as a reader sees them, in order: (the words, the number). A count is
    a number in words, or digits, right before "runs", in any case, as "five runs", "Five Runs", "twenty one runs"
    or "21 runs". Other forms are not read, so that a number near "runs" that is no count is not taken for one:
    "five independent runs", "a five-run study", "one run"."""
    return [(m.group(), n) for m in COUNT_OF_RUNS.finditer(words) if (n := number_of(m.group(1))) is not None]


def check_front(path):
    """This check guards against honest mistakes by a writer, human or agent, who follows AGENTS.md, and not against a
    writer who means to hide something. It fails closed where that is cheap, and leaves a gap where failing closed
    would refuse more honest pages. It reads Markdown by hand, and cannot match a renderer exactly. The module's
    docstring names the honest forms it refuses, so that a writer can reword them, and its gaps, as its reviews
    found them. Others likely remain.

    It holds the front page to the grammar above, from its first line to the end of `## Status`, and the table under
    Status to the registers and the notes of the runs it names."""
    name = os.path.relpath(path, ROOT) if path.startswith(ROOT) else path
    try:
        # Python reads "\r\n" and a lone "\r" as "\n", as CM 2.1 ends a line at each.
        lines = open(path, encoding="utf-8").read().split("\n")
    except (OSError, ValueError) as err:
        return [f"{name}: cannot be read: {err}"], 0
    change = "if the finding's runs are named another way now, change check_front"
    # Below the section, the lines of a block of code fenced at a line's start are not read, up to the first fence
    # after one to three spaces. The grammar refuses a fence above the section's end.
    first = next((n for n, line in enumerate(lines) if line == "## Status"), len(lines))
    code = fenced(lines, next((n for n in range(first + 1, len(lines)) if lines[n].startswith("## ")), len(lines)))
    heads = [n for n, line in enumerate(lines) if line == "## Status" and n not in code]
    second = status_headings(lines, code)
    spaced = set() if heads else {n for n in second if lines[n].rstrip(" \t") == "## Status"}
    wrong = [f"{name}, line {n + 1}: the heading `## Status` has white space at its end; write it `## Status`, with "
             f"nothing after it" if n in spaced else
             f"{name}, line {n + 1}: a renderer may show it as a heading that reads \"Status\"; the page has one such "
             f"heading, written `## Status`, and this check reads the section under it" for n in sorted(second)]
    if len(heads) != 1:
        if not heads and spaced:
            return wrong, 0
        return wrong + [f"{name}: it should have one `## Status` heading, and has {len(heads)}; {change}"], 0
    head = heads[0]
    end = next((n for n in range(head + 1, len(lines)) if lines[n].startswith("## ")), len(lines))

    def refused(k, fault):
        if k < head:
            return (f"{name}, line {k + 1}: above `## Status` the page holds {fault}; there it holds only its title, "
                    f"prose and empty lines, so that nothing there can hide the heading or open a block around it")
        return (f"{name}, line {k + 1}: `## Status` holds {fault}; the section is prose, a table and change notes, "
                f"and this check reads its words as prose")

    # Each line from the first to the end of the section is of a kind the grammar allows. The table is held below.
    # The rules for marks are held for each paragraph, since a code span or a link may run over a line's end.
    paragraphs, para = [], []
    for k, line in enumerate(lines[:end]):
        if k == 0:
            fault = title_fault(line)
            if fault:
                wrong.append(f"{name}, line 1: {fault}")
        elif not (k in second or k == head or not line or (k > head and line.startswith("|"))):
            fault = prose_fault(line, goes_on=bool(para))
            if fault:
                wrong.append(refused(k, fault))
            para.append(k)
            continue
        if para:
            paragraphs.append(para)
            para = []
    if para:
        paragraphs.append(para)
    for para in paragraphs:
        text = "\n".join(lines[k] for k in para)
        found = marks_fault(text)
        if found:
            wrong.append(refused(para[0] + text.count("\n", 0, found[0]), found[1]))
    # A table is the lines from one that starts with `|` to the next empty line. GFM ends a table at a blank line or
    # at the start of another block, and reads any other line after the rows as one more row. So each line of the
    # table must start with `|`. GFM counts a line of spaces and tabs as blank, and not a line of U+00A0. Here such a
    # line goes on the table, and is refused, since it does not start with `|`. Renderers differ on it: pandoc's gfm
    # reader ends the table there (run), as markdown-it-py does by a review's account; by a reading of cmark-gfm's
    # source, not run, GitHub reads it, and the lines after it, as rows.
    tables, n = [], head + 1
    while n < end:
        if lines[n].lstrip().startswith("|"):
            start = n
            while n < end and lines[n]:
                n += 1
            tables.append((start, lines[start:n]))
        else:
            n += 1
    if len(tables) != 1:
        return wrong + [f"{name}: `## Status` should hold one table, and holds {len(tables)}; {change}"], 0
    start, table = tables[0]
    loose = next((k for k, line in enumerate(table) if not line.startswith("|")), None)
    if loose is not None:
        return wrong + [f"{name}, line {start + loose + 1}: each line of the table under `## Status` should start with `|`; "
                        f"this one does not: {table[loose][:60]}"], 0
    spaced = next((k for k, line in enumerate(table) if line != line.rstrip(" \t")), None)
    if spaced is not None:
        return wrong + [f"{name}, line {start + spaced + 1}: a line of the table under `## Status` has white space at its "
                        f"end; write it \"| a | b | c |\", with nothing after the last `|`"], 0
    heading = table_cells(table[0])
    if len(table) < 3 or not heading or len(heading) != 3 or not all(heading):
        return wrong + [f"{name}, line {start + 1}: the table under `## Status` should have a heading of three cells, a line "
                        f"of dashes for three, and a row or more, written as \"| a | b | c |\" and \"| --- | --- | --- |\""], 0
    if not DASH_LINE.fullmatch(table[1]):
        fault = words_fault(table[1])
        return wrong + [f"{name}, line {start + 2}: the line of dashes of the table under `## Status` should be written "
                        f"\"| --- | --- | --- |\", with a colon at either end of a cell's dashes if you like"
                        + (f"; it holds {fault}" if fault else "")], 0
    fault = next((f for f in map(cell_fault, heading) if f), None)
    if fault:
        wrong.append(f"{name}, line {start + 1}: the heading of the table under `## Status` holds {fault}")
    rows = table[2:]
    if start - 1 != head and lines[start - 1]:
        wrong.append(f"{name}, line {start + 1}: the table under `## Status` should have an empty line above it; some "
                     f"renderers, as pandoc, read a table under a line of prose as part of that prose")
    # The change notes, read in each paragraph and each line of the table, outside code spans (CM 6.1). A dated change
    # note names nothing, and counts nothing: it may quote what was taken out. So each is blanked, each character but
    # a line break made a space, and the lines stay as they were. Of the change notes only the first fault is given.
    # A note's date holds "-" and a digit, so a row's cells refuse it by their own rules.
    section = lines[head + 1:end]
    joined = "\n".join(section)
    marks = skeleton(joined)
    blocks, offset, first = [], 0, None
    for k, line in enumerate(section, head + 1):
        in_table = start <= k < start + len(table)
        if first is not None and (in_table or not line.strip(" \t")):
            blocks.append((first, offset - 1))
            first = None
        if in_table:
            blocks.append((offset, offset + len(line)))
        elif first is None and line.strip(" \t"):
            first = offset
        offset += len(line) + 1
    if first is not None:
        blocks.append((first, len(joined)))
    seen = list(joined)
    for a, b in blocks:
        notes, fault = change_notes(marks[a:b])
        for x, y in notes:
            seen[a + x:a + y] = [ch if ch == "\n" else " " for ch in joined[a + x:a + y]]
        if fault:
            line_no = head + 2 + joined.count("\n", 0, a + fault[0])
            wrong.append(f"{name}, line {line_no}: under `## Status`, {fault[1]}")
            break
    seen = "".join(seen).split("\n")
    # The paragraph above the table, read as a reader sees its words. Its lines are found as the page has them, and
    # a paragraph that holds only change notes, blank once they are blanked, is passed over.
    above = []
    for k in range(start - head - 2, -1, -1):
        if section[k]:
            above.insert(0, seen[k])
        elif "".join(above).strip(" "):
            break
        else:
            above = []
    counts = counts_of_runs(words_shown(" ".join(above)))
    if counts and counts[0][1] != len(rows):
        wrong.append(f"{name}: it says \"{counts[0][0]}\" above a table of {len(rows)}")
    registers, seen_runs = {}, set()
    for n, row in enumerate(rows, 1):
        cells = table_cells(row)
        at = f"{name}, row {n} of the table under Status"
        if cells is None:
            wrong.append(f"{at}: it should be written \"| a | b | c |\", with a `|` at each end")
            continue
        if len(cells) != 3:
            wrong.append(f"{at}: it should have three cells: the run, the subject, and what the run showed; it has {len(cells)}")
            continue
        fault = "a cell with no words" if not all(cells) else next((f for f in map(cell_fault, cells) if f), None)
        if fault:
            wrong.append(f"{at}: it holds {fault}")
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
        if run_path in seen_runs:
            wrong.append(f"{at}: {run} is in the table twice")
        seen_runs.add(run_path)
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
        # A link's address in a claim is not shown, so its numbers and arms are not read.
        claims = without_addresses(cells[2])
        for k, claim in enumerate(claims.split(";"), 1):
            part = at if ";" not in claims else f"{at}, claim {k}"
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
    # Every comparison of that kind, whatever its rule answered, is named in the section: its two arms, as
    # "`a` against `b`", in a row of the table or a paragraph, with its run the last run named before them. A
    # comparison that is shown, for, is named in a row. The table's heading and line of dashes name nothing, nor does a
    # change note, which is blanked above. A link's address is not shown, so it names nothing either.
    blocks, para = [], []
    for k, line in enumerate(seen, head + 1):
        if start <= k < start + len(table) or not line:
            if para:
                blocks.append((without_addresses(flat(" ".join(para))), False))
                para = []
            if line and k >= start + 2:
                blocks.append((without_addresses(flat(line)), True))
        else:
            para.append(line)
    if para:
        blocks.append((without_addresses(flat(" ".join(para))), False))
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
    "2026-01-05-four": "The rule says +0.27 (+0.07 to +0.47) | shown: passes more, and that is all it says.",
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
ROW_FOUR = "| [`2026-01-05-four`](runs/made/a/2026-01-05-four) | a made-up model | `notes` against `names`: +0.27 (+0.07 to +0.47) |"
NOTE = "*(Changed 2026-01-04 by a made-up writer: this said \"one run\".)*"
UNOTE = "_(Changed 2026-01-04 by a made-up writer: this said \"one run\".)_"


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
     "a pair named only in a change note across an empty line", "line 12: under `## Status`, a change note that does not close in its paragraph"),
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
    (False, made_front(after=("\u00a0" * 4 + TWO, NOTE)), "a line that begins with four no-break spaces",
     "line 12: `## Status` holds the character U+00A0"),
    (False, made_front(after=("> " + TWO, NOTE)), "a pair named only in a quote", "line 12: `## Status` holds a quote"),
    (False, made_front(after=(TWO + "\u2028", "> " + TWO, NOTE)), "a quote after a line that holds U+2028",
     "line 14: `## Status` holds a quote"),
    (False, made_front(after=("1. " + TWO, NOTE)), "a pair named only in a numbered list item", "holds a line that begins as a list item"),
    (False, made_front(after=("A made-up paragraph.\n1. " + TWO, NOTE)), "a pair named only in a list item that begins with 1 inside a paragraph",
     "line 13: `## Status` holds a line that begins as a list item"),
    (False, made_front(after=("2. " + TWO, NOTE)), "a pair named only in a list item that begins with 2, at a paragraph's start",
     "line 12: `## Status` holds a line that begins as a list item"),
    (False, made_front(after=("1.\n" + TWO, NOTE)), "\"1.\" alone at a paragraph's start, which opens a list there",
     "line 12: `## Status` holds a line that begins as a list item"),
    (False, made_front(after=("A made-up paragraph.\n- " + TWO, NOTE)), "a pair named only in a bulleted list item inside a paragraph",
     "line 13: `## Status` holds a line that begins as a list item"),
    (False, made_front(after=("A made-up paragraph.\n+ " + TWO, NOTE)), "a pair named only in a list item with \"+\" inside a paragraph",
     "line 13: `## Status` holds a line that begins as a list item"),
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
     "line 8: the table under `## Status` should have an empty line above it"),
    (False, made_front(heading="Runs: a | b\n\u00a0\n| Run | Subject | Claim |"), "a table under a line that holds only a no-break space",
     "line 9: the table under `## Status` should have an empty line above it"),
    (True, made_front().replace("## Status\n\n**A made-up finding.** The runs behind it:\n\n", "## Status\n"), "a table right under the heading", ""),
    (False, made_front(rows=(ROW_ONE, ROW_THREE, "\u00a0", "x | y | z")), "a row after a line that holds only a no-break space",
     "line 11: each line of the table under `## Status` should start with `|`; this one does not"),
    (False, made_front(rows=(ROW_ONE, ROW_THREE, "\u3000", "x | y | z")), "a row after a line that holds only an ideographic space",
     "line 11: each line of the table under `## Status` should start with `|`; this one does not"),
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
    (False, made_front(after=("One more note. " + UNOTE.replace("\"one run\"", TWO),)),
     "a pair named only in a change note written with \"_\"", "should name `notes` against `names` of 2026-01-02-two"),
    (False, made_front(after=("One more note. (Changed 2026-01-04 by a made-up writer: this said " + TWO + ")",)),
     "a pair named only in a change note with no \"*\" or \"_\"", "should name `notes` against `names` of 2026-01-02-two"),
    (False, made_front(after=("One more note. (Changed 2026-01-04 by a made-up writer: two things: a) a row; b) this said " + TWO + ")",)),
     "a pair named only in a change note with no \"*\" or \"_\", after a stray \")\" in it",
     "line 12: under `## Status`, a change note with no \"*\" or \"_\" in a paragraph whose brackets do not balance"),
    (False, made_front(after=("One more note. (Changed 2026-01-04 by a made-up writer: a) a row went; this said " + TWO + ") (and see",)),
     "a pair named only in a change note with no \"*\" or \"_\", after a stray \")\", in a paragraph with as many \"(\" as \")\", "
     "where a \")\" closes nothing",
     "line 12: under `## Status`, a change note with no \"*\" or \"_\" in a paragraph whose brackets do not balance"),
    (False, made_front(after=(TWO, "(Changed 2026-02-30 by a made-up writer: this said \"one run\".)")),
     "a change note with no \"*\" or \"_\" whose date is no date", "2026-02-30, is no date"),
    (False, made_front(after=(TWO, "(Changed 2026-01-04 by a made-up writer: this said \"*(Added 2026-01-03 later.)*\".)")),
     "a change note inside a change note with no \"*\" or \"_\"", "line 14: under `## Status`, a \"*(\" inside a change note"),
    (False, made_front(after=(TWO, NOTE[:-1] + "_")), "a change note that opens with \"*(\" and closes with \")_\"",
     "line 14: under `## Status`, a change note that does not close with \")*\""),
    (False, made_front(after=(TWO + " _A made-up word (in brackets)_ follows.", NOTE)), "a \")_\" that closes no change note",
     "line 12: under `## Status`, a \")_\" that closes no change note"),
    (False, made_front(after=(TWO.replace("`2026-01-02-two`, ", "`2026-01-02-two`, *(Changed 2026-01-04 by a made-up writer: some "
                                          "words.) In `2026-01-01-one` (the first row)* "), NOTE)),
     "another run named after the \")\" that closes a change note's \"(\", and before its \")*\"",
     "line 12: under `## Status`, a change note that does not close with \")*\" where its brackets close"),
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
    # Honest edits, which must pass.
    (True, made_front(rows=(ROW_ONE, ROW_THREE, ROW_FOUR)).replace("The runs", "The three runs"), "a new row, and a count of runs that holds it",
     "", MADE_REGISTER + made_entry("2026-01-05-four", "+0.27 (+0.07 to +0.47) | shown: passes more")),
    (True, made_front(after=(TWO, NOTE, "*(Added 2026-01-05 by a made-up writer: the words on `2026-01-02-two`.)*")),
     "a new change note", ""),
    (True, made_front(after=(TWO + " Its note is [here](runs/made/a/2026-01-02-two), and reads `+0.10 | cannot tell`.", NOTE)),
     "a paragraph with a link and a code span that holds a \"|\"", ""),
    (True, made_front(after=(TWO, "Its interval begins at \u22120.05, below zero.", NOTE)), "the minus sign U+2212 in a paragraph", ""),
    (True, made_front(after=(TWO.replace(" gave ", "  gave "), NOTE)).replace("The runs", "The two  runs"),
     "two spaces in a line of prose, and in a count of runs that is right", ""),
    (True, made_front(after=(TWO.replace(" gave +0.10 (\u22120.05 to", " gave\n+0.10 (\n\u22120.05 to"),
                             "'Cannot tell' is one of the rule's three answers.", NOTE)),
     "a paragraph wrapped so that its lines begin with \"+\" and the minus sign, and a line that begins with \"'\"", ""),
    (True, made_front().replace("The runs", NOTE.replace("one run", "five runs") + " The two runs"),
     "a count of runs that is right, after an old count quoted in a change note", ""),
    (True, made_front(after=(TWO.replace("`2026-01-02-two`, ", "`2026-01-02-two`, *(Changed 2026-01-04 by a made-up writer: "
                                         "this said\n\"one run\" and more words that fill a whole line\nhere.)* "),)),
     "a change note that fills a whole line between a run and its pair", ""),
    (True, made_front(after=(TWO + " Its words are `a[0]` and `b](c)`, in code.", NOTE)), "brackets in code spans", ""),
    (True, made_front().replace("The runs", UNOTE.replace("one run", "five runs") + " The two runs"),
     "a count of runs that is right, after an old count quoted in a change note written with \"_\"", ""),
    (True, made_front(after=(TWO, UNOTE)), "a change note written with \"_\", on a line of its own", ""),
    (True, made_front(after=(TWO, NOTE.replace("\"one run\"", "\"one run (of two)\""))), "a change note with brackets in it", ""),
    (True, made_front().replace("The runs", "The Two Runs"), "a count of runs that is right, in capitals", ""),
    (True, made_front().replace("The runs", "On 2026-01-04 the runs"), "a date two words before \"runs\"", ""),
    (True, made_front().replace("The runs", "It held five tasks. The runs"), "a number in the sentence before \"runs\"", ""),
    # Numbers near "run" or "runs" that are no count, or a count in a form not read, over a table of three rows.
    (True, made_front(rows=(ROW_ONE, ROW_THREE, ROW_FOUR)).replace("The runs", "The five independent runs"),
     "a count of runs with a word between its number and \"runs\", which is not read, so that a wrong one passes", "",
     MADE_REGISTER + made_entry("2026-01-05-four", "+0.27 (+0.07 to +0.47) | shown: passes more")),
    (True, made_front(rows=(ROW_ONE, ROW_THREE, ROW_FOUR)).replace(
        "The runs", "One try, or one run, is data. It is shown by its run's own rule, fixed before the run, in two or more "
                    "independent runs. The runs"),
     "the words of AGENTS.md on one run and on two or more independent runs", "",
     MADE_REGISTER + made_entry("2026-01-05-four", "+0.27 (+0.07 to +0.47) | shown: passes more")),
    (True, made_front(rows=(ROW_ONE, ROW_THREE, ROW_FOUR)).replace("The runs", "The made-up rows used 23 tasks in each run. The runs"),
     "a number of tasks before \"each run\"", "",
     MADE_REGISTER + made_entry("2026-01-05-four", "+0.27 (+0.07 to +0.47) | shown: passes more")),
    (True, made_front(rows=(ROW_ONE, ROW_THREE, ROW_FOUR)).replace(
        "**A made-up finding.**", "The two runs of 2026-01-01 used other tasks.\n\n**A made-up finding.**"),
     "a number right before \"runs\" in an earlier paragraph, which is not read", "",
     MADE_REGISTER + made_entry("2026-01-05-four", "+0.27 (+0.07 to +0.47) | shown: passes more")),
    (True, made_front().replace("The runs", "(Corrected 2026-01-04, later, by a made-up writer: this said \"five runs\".) The two runs"),
     "a count of runs that is right, after an old count quoted in a change note with no \"*\" or \"_\"", ""),
    (True, made_front(after=(TWO + " *(Changed\n2026-01-04 by a made-up writer: this said \"one run\".)*",)),
     "a change note wrapped between its word and its date", ""),
    (True, made_front(after=(TWO + "\nIts made-up tries numbered\n78. That was all.", NOTE)),
     "a paragraph wrapped so that a line goes on it with \"78.\", which opens no list there", ""),
    (True, made_front(after=(TWO + "\nThe made-up tasks that no arm passed numbered\n1.", NOTE)),
     "a paragraph wrapped so that a line goes on it with \"1.\" alone, which opens no list there", ""),
    (True, made_front(after=(TWO + "\nThe made-up tasks were\n+\nthe made-up drills.", NOTE)),
     "a paragraph wrapped so that a line goes on it with \"+\" alone, which opens no list there", ""),
    (True, made_front().replace("The runs behind it:", "(Changed 2026-01-04 by a made-up writer: (a) a row went; (b) this said "
                                                       "\"five runs\".) The two runs behind it:"),
     "a change note with no \"*\" or \"_\" whose brackets balance, with brackets in it", ""),
    (True, made_front().replace("The runs behind it:", "The runs behind it (see the new row (Added 2026-01-04 by a made-up writer: "
                                                       "the row of `2026-01-03-three`.)):"),
     "a change note with no \"*\" or \"_\" set inside brackets of the page's own words", ""),
    (True, made_front().replace("\nEnd.\n", "\nEnd.[^n]\n\n## ~~Old~~ Notes\n\n## Setup at ~5 minutes\n\n[^n]: A made-up footnote.\n"),
     "below the section, a heading with struck-out words, one with a lone \"~\", and a footnote", ""),
    (True, made_front().replace("\nEnd.\n", "\nEnd.\n\n```sh\n# start the tasks, and keep the status in ~/out and ~/log\n    ```\n~~~\n"
                                "```sh\n## Status\n```\n\n~~~\n## Status\n~~~\n\n````\n```\n## Status\n````\n"),
     "below the section, blocks of code fenced at a line's start, that hold \"## Status\" and a comment with two \"~\" and the "
     "letters of \"status\", and lines that close no fence", ""),
    (True, made_front().replace("\nEnd.\n", "\nEnd.\n\n```\nStatus\n```\n------\n"),
     "below the section, \"Status\" in a block of code fenced at a line's start, over its closing fence and a line of \"-\"", ""),
    (True, made_front().replace("\nEnd.\n", "\nEnd.\n\n```\n<h2>Status</h2>\n```\n"),
     "below the section, a heading in HTML in a block of code fenced at a line's start", ""),
    (True, made_front().replace("\nEnd.\n", "\nEnd.\n\n~~~~\n~~~\n## Status\n~~~~\n"),
     "below the section, \"## Status\" after a line of three \"~\" in a block of code fenced with four", ""),
    # A row a renderer splits otherwise than the check did.
    (False, made_front(rows=("|" + ROW_ONE, ROW_THREE)), "a row with one more \"|\" at its start, whose claim a renderer drops",
     "row 1 of the table under Status: it should have three cells: the run, the subject, and what the run showed; it has 4"),
    (False, made_front(rows=(ROW_ONE.replace(" | `notes`", " \\| `notes`"), ROW_THREE)),
     "a row whose claim a renderer reads into its second cell, past an escaped \"|\"", "row 1 of the table under Status: it holds a \"\\\""),
    (False, made_front(heading="|| Run | Subject | Claim |"), "a heading with one more \"|\" at its start, so that a renderer reads no table",
     "line 7: the table under `## Status` should have a heading of three cells"),
    (False, made_front().replace("| --- | --- | --- |", "| ---\u00a0| --- | --- |"), "a line of dashes that holds U+00A0, so that a renderer reads no table",
     "line 8: the line of dashes of the table under `## Status` should be written \"| --- | --- | --- |\", with a colon at "
     "either end of a cell's dashes if you like; it holds the character U+00A0"),
    # A claim whose number a reader does not see.
    (False, made_front(rows=(ROW_ONE.replace("+0.30 (+0.10 to +0.50)", "[a large gain](+0.30)"), ROW_THREE)),
     "a claim whose number is only in a link's address", "row 1 of the table under Status: it gives no number"),
    # Forms a renderer reads as the check does. The grammar refuses them, to keep the page in one plain form.
    (False, made_front(rows=(ROW_ONE + "|", ROW_THREE)), "a row with one more \"|\" at its end, which a renderer drops as an empty cell",
     "row 1 of the table under Status: it should have three cells: the run, the subject, and what the run showed; it has 4"),
    (False, made_front(rows=(ROW_ONE.replace("| a made-up model |", "|  |"), ROW_THREE)), "a row with an empty cell",
     "row 1 of the table under Status: it holds a cell with no words"),
    (False, made_front(heading="| Run | Subject\u00a0of it | Claim |"), "a heading cell that holds U+00A0",
     "line 7: the heading of the table under `## Status` holds the character U+00A0"),
    (False, made_front(rows=(ROW_ONE + " ", ROW_THREE)), "a row with a space after its last \"|\"",
     "line 9: a line of the table under `## Status` has white space at its end"),
    (False, made_front().replace("## Status\n", "## Status \n"), "the heading with a space at its end",
     "line 3: the heading `## Status` has white space at its end"),
    (False, made_front().replace("# Made\n", "# Made #\n"), "a title with closing marks", "line 1: the page should begin with its title"),
    (False, made_front().replace("# Made\n", "# Made\u00a0page\n"), "a title that holds U+00A0", "line 1: its title holds the character U+00A0"),
    # A count of runs that a renderer shows as "five runs".
    (False, made_front().replace("The runs", "The five  runs"), "a count of runs with two spaces", "it says \"five runs\" above a table of 2"),
    (False, made_front().replace("The runs", "The five\n  runs"), "a count of runs across two lines, the second indented",
     "it says \"five runs\" above a table of 2"),
    (False, made_front().replace("The runs", "The five \nruns"), "a count of runs across two lines, the first with a space at its end",
     "it says \"five runs\" above a table of 2"),
    (False, made_front().replace("The runs", "The five\truns"), "a count of runs with a tab", "it says \"five runs\" above a table of 2"),
    (False, made_front().replace("The runs", "The five *runs*"), "a count of runs with emphasis", "it says \"five runs\" above a table of 2"),
    (False, made_front().replace("The runs", "The five&#32;runs"), "a count of runs with a character reference", "line 5: `## Status` holds an \"&\""),
    (False, made_front().replace("The runs", "The five\\\nruns"), "a count of runs across a break made by \"\\\"",
     "line 5: `## Status` holds a \"\\\""),
    (False, made_front().replace("The runs", "The fi\u200bve runs"), "a count of runs with a zero-width space in its word",
     "line 5: `## Status` holds the character U+200B"),
    (False, made_front().replace("The runs", "The $five$ runs"), "a count of runs as math", "line 5: `## Status` holds a \"$\""),
    (False, made_front().replace("The runs", "The :five: runs"), "a count of runs as an emoji", "line 5: `## Status` holds a word between colons"),
    (False, made_front().replace("The runs", "The five\u034f runs"), "a count of runs with a combining grapheme joiner, which shows nothing",
     "line 5: `## Status` holds the character U+034F"),
    (False, made_front().replace("The runs", "The five\u2800runs"), "a count of runs with a blank braille pattern, which shows as a space",
     "line 5: `## Status` holds the character U+2800"),
    (False, made_front().replace("The runs", "The \uff15 runs"), "a count of runs with a fullwidth digit", "line 5: `## Status` holds the character U+FF15"),
    (False, made_front().replace("The runs", "The f\u0456ve runs"), "a count of runs with a Cyrillic letter", "line 5: `## Status` holds the character U+0456"),
    (False, made_front().replace("The runs", "The ~~two runs~~ five runs"), "a count of runs after one struck out",
     "line 5: `## Status` holds a \"~\""),
    (False, made_front().replace("The runs", NOTE.replace("one run", "two runs") + " The five runs"),
     "a count of runs after one quoted in a change note", "it says \"five runs\" above a table of 2"),
    (False, made_front().replace("The runs", UNOTE.replace("one run", "two runs") + " The five runs"),
     "a count of runs after one quoted in a change note written with \"_\"", "it says \"five runs\" above a table of 2"),
    (False, made_front().replace("The runs", "(Changed 2026-01-04 by a made-up writer: this said \"two runs\".) The five runs"),
     "a count of runs after one quoted in a change note with no \"*\" or \"_\"", "it says \"five runs\" above a table of 2"),
    (False, made_front().replace("The runs behind it:", "*(Changed 2026-01-04 by a made-up writer: this said \"two runs\".) The five "
                                 "runs behind it are those of the table (below)*:"),
     "a count of runs after the \")\" that closes a change note's \"(\", and before its \")*\"",
     "line 5: under `## Status`, a change note that does not close with \")*\" where its brackets close"),
    (False, made_front().replace("The runs behind it:", "*(Changed 2026-01-04 by a made-up writer: this said \"one run\".) That was "
                                 "all.*\n\nThe five runs behind it are *those of the table (below)*:"),
     "a count of runs in the paragraph after a change note's, before a \")*\"",
     "line 5: under `## Status`, a change note that does not close with \")*\" where its brackets close"),
    (False, made_front().replace("The runs", "The Five Runs"), "a count of runs in capitals", "it says \"Five Runs\" above a table of 2"),
    (False, made_front().replace("The runs", "FIVE RUNS"), "a count of runs in upper case", "it says \"FIVE RUNS\" above a table of 2"),
    (False, made_front().replace("The runs", "The 21 runs"), "a count of runs in digits", "it says \"21 runs\" above a table of 2"),
    (False, made_front().replace("The runs", "The thirty runs"), "a count of runs in a word over twenty",
     "it says \"thirty runs\" above a table of 2"),
    (False, made_front().replace("The runs", "The Twenty-One runs"), "a count of runs in two words joined by a dash",
     "it says \"Twenty-One runs\" above a table of 2"),
    (False, made_front().replace("The runs", "The twenty one runs"), "a count of runs in two words with a space between",
     "it says \"twenty one runs\" above a table of 2"),
    (False, made_front().replace("The runs behind it:", "Five runs showed it. The two runs behind it:"),
     "a count of runs that is wrong, before one that is right", "it says \"Five runs\" above a table of 2"),
    (False, made_front().replace("The runs behind it:", "Five runs are behind it:\n\n*(Added 2026-01-04 by a made-up writer: the "
                                 "row of `2026-01-03-three`.)*"),
     "a count of runs above a paragraph that holds only a change note", "it says \"Five runs\" above a table of 2"),
    (False, made_front().replace("The runs behind it:", "Five runs are behind it:\n\n*(Added 2026-01-04 by a made-up writer: the "
                                 "row of\n`2026-01-03-three`.)*"),
     "a count of runs above a paragraph of two lines that holds only a change note", "it says \"Five runs\" above a table of 2"),
    (False, made_front().replace("The runs behind it:", "Five runs are behind it:\n\n(Added 2026-01-04 by a made-up writer: the "
                                 "row of `2026-01-03-three`.)"),
     "a count of runs above a paragraph that holds only a change note with no \"*\" or \"_\"",
     "it says \"Five runs\" above a table of 2"),
    (False, made_front().replace("The runs behind it:", "(Changed 2026-01-04 by a made-up writer: a) a row went; b) this said "
                                 "\"five runs\".) The two runs behind it:"),
     "an old count of runs after a stray \")\" in a change note with no \"*\" or \"_\"",
     "line 5: under `## Status`, a change note with no \"*\" or \"_\" in a paragraph whose brackets do not balance"),
    # A second heading that reads "Status", or a line above the heading.
    (False, made_front().replace("# Made\n\n", "# Made\n\n<!--\n\n").replace("\n\n## After", "\n\n## Hidden\n\n-->\n\n ## Status\n\nWords no check reads.\n\n## After"),
     "a checked section inside a comment, and a section a reader sees", "line 22: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("# Made\n\n", "# Made\n\n<!-- A made-up comment. -->\n\n"), "a comment above the heading",
     "line 3: above `## Status` the page holds a \"<\" that may open HTML"),
    (False, made_front().replace("# Made", "Made\n===="), "a page that does not begin with \"# \" and its title", "line 1: the page should begin with its title"),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n ## Status\n\nWords no check reads.\n"), "a second heading, indented by a space, after the section",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n### Status ###\n"), "a second heading of another level, with closing marks",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n> ## Status\n"), "a second heading in a quote",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n> > ## Status\n"), "a second heading in a quote inside a quote",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n- ## Status\n"), "a second heading in a list item",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\nStatus\n======\n"), "a second heading over a line of equals signs",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n<h2>Status</h2>\n"), "a second heading in HTML",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## [Status][x]\n\n[x]: https://example.com\n"),
     "a second heading in a reference link's words", "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## [Sta][x]tus\n\n[x]: https://example.com\n"),
     "a second heading with a reference link inside its word", "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## Status[^a]\n\n[^a]: A made-up footnote.\n"),
     "a second heading with a footnote", "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## Sta<!-- >x -->tus\n"), "a second heading with a comment that holds \">\"",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## [Sta](x \"a)b\")tus\n"), "a second heading with a link whose title holds \")\"",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n<h2>Sta<!-- >x -->tus</h2>\n"), "a second heading in HTML, with a comment that holds \">\"",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n[Sta][x]tus\n======\n\n[x]: https://example.com\n"),
     "a second heading over a line of equals signs, with a reference link", "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## \uff33\uff54\uff41\uff54\uff55\uff53\n"), "a second heading in fullwidth letters",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## \u0405tatus\n"), "a second heading with a Cyrillic letter",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## S&#116;atus\n"), "a second heading with a character reference",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## \u24c8tatus\n"), "a second heading with a circled letter",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.[^s]\n\n[^s]: ## Status\n\n    Words no check reads.\n"),
     "a second heading in a footnote's definition", "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## ~~Old~~ Status\n"), "a second heading with a struck-out word before it",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## Status ~~v1~~\n"), "a second heading with a struck-out word after it",
     "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n## ~Old~ Status\n"), "a second heading with a word struck out by one \"~\" at "
     "each end", "line 20: a renderer may show it as a heading that reads \"Status\""),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n```\nx\n   ```\n## Status\n"),
     "a second heading after a block of code whose closing fence has three spaces before it", "it should have one `## Status` heading, and has 2"),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n```a`b\n## Status\n```\n"),
     "a second heading after backticks that open no block of code, since a backtick follows them", "it should have one `## Status` heading, and has 2"),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n1. Run it:\n\n   ```sh\n   x\n## Status\n   ```\n"),
     "a second heading that ends a list item, and so a block of code fenced in it", "it should have one `## Status` heading, and has 2"),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n ```\nx\n```\n## Status\n"),
     "a second heading after a block of code whose opening fence has a space before it, closed by a fence at a line's start",
     "it should have one `## Status` heading, and has 2"),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n   ~~~\nx\n~~~\n\n## Status\n"),
     "a second heading after a block of code whose opening fence of tildes has three spaces before it, closed by one at a "
     "line's start", "it should have one `## Status` heading, and has 2"),
    (False, made_front().replace("\nEnd.\n", "\nEnd.\n\n    ```\n## Status\n```\n"),
     "a second heading after backticks with four spaces before them, which open no block of code",
     "it should have one `## Status` heading, and has 2"),
    # Lines of the section that a renderer reads otherwise than the check did.
    (False, made_front(after=("x | y\n---\v| ---\nx | y | " + TWO, NOTE)), "a second table whose line of dashes holds \\v",
     "line 13: `## Status` holds a table's line of dashes outside the table"),
    (False, made_front(after=("x | y\n---\f| ---\nx | y | " + TWO, NOTE)), "a second table whose line of dashes holds \\f",
     "line 13: `## Status` holds a table's line of dashes outside the table"),
    (False, made_front(after=(TWO + "\n\u00a0\nIt is the second run.", NOTE)), "a line of U+00A0 inside a paragraph",
     "line 13: `## Status` holds the character U+00A0"),
    (False, made_front(after=(TWO, "   ", NOTE)), "a line of spaces", "line 14: `## Status` holds white space at its start or its end"),
    (False, made_front(after=(TWO, "@made-up-writer wrote this.", NOTE)), "a line of prose that begins with a mark no prose begins with",
     "line 14: `## Status` holds a line that begins with \"@\""),
    (False, made_front(after=(TWO.replace("`notes` against `names`", "![`notes` against `names`](made.png)"), NOTE)),
     "a pair named only in an image's words", "line 12: `## Status` holds an image"),
    (False, made_front(after=(TWO.replace("`notes` against `names`", "the arms[^`notes` against `names`]"), NOTE)).replace(
        "\nEnd.\n", "\nEnd.\n\n[^`notes` against `names`]: A made-up footnote.\n"),
     "a pair named only in a footnote's label", "line 12: `## Status` holds a footnote"),
    (False, made_front(after=(TWO.replace("`notes` against `names`", "[the arms][`notes` against `names`]"), NOTE)).replace(
        "\nEnd.\n", "\nEnd.\n\n[`notes` against `names`]: runs/made/a/2026-01-02-two\n"),
     "a pair named only in a reference link's label", "line 12: `## Status` holds a reference link"),
    (False, made_front(after=(TWO.replace("`notes` against `names`", "[the arms](runs/made/a/2026-01-02-two \"`notes` against `names`\")"), NOTE)),
     "a pair named only in a link's title", "line 12: `## Status` holds a link whose address holds white space"),
    (False, made_front(after=(TWO.replace("In `2026-01-02-two`", "In [the run](`2026-01-02-two`)"), NOTE)),
     "a pair whose run is named only in a link's address", "should name `notes` against `names` of 2026-01-02-two"),
    (False, made_front(after=(TWO.replace("`2026-01-02-two`,", "`2026-01-02-two` (see](`2026-01-01-one`)),"), NOTE)),
     "another run named between the pair and its run, after a \"](\" that opens no link",
     "line 12: `## Status` holds a \"[\" or \"]\" that is no part of a link"),
    (False, made_front(after=(TWO.replace("`2026-01-02-two`,", "`2026-01-02-two` [and [the other](x) run](`2026-01-01-one`),"), NOTE)),
     "another run named between the pair and its run, in the address of a link around a link",
     "line 12: `## Status` holds a \"[\" or \"]\" that is no part of a link"),
    (False, made_front(after=(TWO.replace("`2026-01-02-two`,", "`2026-01-02-two` and ` 2026-01-01-one `,"), NOTE)),
     "another run named between the pair and its run, in a code span with a space at each end",
     "line 12: `## Status` holds a code span whose words begin or end with a space"),
    (False, made_front(after=(TWO.replace("`2026-01-02-two`,", "`2026-01-02-two` and `2026-01-01-one\n`,"), NOTE)),
     "another run named between the pair and its run, in a code span that closes on the next line",
     "line 12: `## Status` holds a code span whose words begin or end with a space"),
    (False, made_front(after=(TWO.replace("`2026-01-02-two`,", "`2026-01-02-two` and ``2026-01-01-one``,"), NOTE)),
     "another run named between the pair and its run, in a code span that opens with two backticks",
     "line 12: `## Status` holds two backticks together"),
    (False, made_front(after=(TWO.replace("`2026-01-02-two`,", "`2026-01-02-two` and `2026-01-01-one\u034f`,"), NOTE)),
     "another run named between the pair and its run, with a combining grapheme joiner", "line 12: `## Status` holds the character U+034F"),
    (False, made_front(after=(TWO + " It reads `+0.10.", NOTE)), "a backtick that opens no code span",
     "line 12: `## Status` holds a backtick that opens no code span"),
    (False, made_front(after=(TWO + " Its note is [here](runs/`x)`).", NOTE)),
     "a link whose address holds a backtick, so that a renderer pairs the backticks otherwise",
     "line 12: `## Status` holds a link whose address holds a backtick"),
    (False, made_front(after=(TWO, NOTE.replace("\"one run\".)*", "`one run.)*`."))),
     "a change note whose only \")*\" is in a code span", "a change note that does not close"),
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
