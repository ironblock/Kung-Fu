#!/usr/bin/env python3
"""Check the techniques that are written by hand, as "Hand-written techniques" in `design/discs.md` says.

    written.py check [DISCS]    check every hand-written area under DISCS, `discs` by default
    written.py selfcheck        try the check on made-up areas, one fault at a time

`bench/items.py check` calls this check too, so CI runs it with the techniques that are rebuilt from bouts.

An area is hand-written when its `items.toml` begins with `written = "by hand"`. Beside that file are the area's
glossary, `ley.toml`, and, once a bout has handed one of its texts, `texts.toml`. For each such area this checks:

- the fields of each technique, and that no two share an id, or a `probe_rows` (letter case ignored), but for a
  technique and the one that it mends.
- the order: each id in `builds_on` comes before the technique that names it, and an id of another area is in an
  area that comes before this one in the disc's order (`USE` first, then the areas as the disc's README names
  them). A technique whose `about` begins with a command and a comma comes after the technique whose `about` is
  that command alone.
- `mends` and `cut_from`: each technique id is in the file, and each guide has a fact of that number.
- the glossary: each `probe_rows` names at least one row, each row has the name of some technique's `probe_rows`,
  and no row has `since` or `sha`.
- what each row uses. The flags, the rule keys and the metavariables in a row's command are read from it, and each
  must be an action of the technique itself, or of a technique that comes before it in the file, or a part of the
  subcommand. A kind of argument, such as a file in place of a directory, is not read.
- `read`: dated on or after the technique's `on`, and on or after the day of the last commit that changed one of
  its rows, as `git blame` gives it: the author's day, which a rebase keeps. A `read` changed in the same commit
  as the rows passes, so a squash on a later day does not break it. That leave is wide: a `read` line touched in
  the commit that changed the rows passes whatever day it gives, and so do rows and a `read` that are both not
  committed yet. A reviewer reads such a commit. A line that is not committed yet counts as
  changed today. In a shallow clone the days are not known: this part is not judged, and a note says so. A retired
  technique, one that another technique mends, needs no new `read`.
- each text of `texts.toml`. A text of sentences is built from its techniques, and must be each file that holds it,
  byte for byte. A text of rows (`form = "rows"`) is kept as it was handed: its files must be the same as one
  another. Each file must match the SHA-256 sum that its bout recorded, in `run.json` or in an attempt's
  `setup.json`. No text that a bout handed on or after the day a technique was retired holds that technique.

It cannot tell whether a sentence says what a row shows, or whether a command is the fastest one known. `read`
records who judged that.

Written 2026-12-15 by Claude Opus 5.5, for ironblock/Kung-Fu#49.
"""
import datetime
import hashlib
import json
import os
import re
import shlex
import subprocess
import sys
import tempfile
import tomllib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import notes  # noqa: E402

FIELDS = {"id", "about", "text", "probe_rows", "no_row", "read", "builds_on", "by", "run", "on", "cut_from", "mends"}
NEEDED = ("id", "about", "text", "by", "on")
TEXT_FIELDS = {"name", "title", "items", "files", "form", "lead", "ley"}
# What a subcommand's smallest form that runs holds, so a row may use it with the subcommand's technique alone.
PARTS = {
    "ast-grep run": {("flag", "--pattern"), ("flag", "-p")},
    "ast-grep scan": {("flag", "--inline-rules"), ("key", "id"), ("key", "language"), ("key", "rule"), ("key", "pattern")},
    "ast-grep outline": set(),
}


def is_written(items_path):
    try:
        return tomllib.load(open(items_path, "rb")).get("written") == "by hand"
    except (OSError, tomllib.TOMLDecodeError):
        return False


def areas_in_order(disc):
    """The hand-written areas of a disc, `USE` first, then as the disc's README names them, then by name."""
    found = {}
    for area in sorted(os.listdir(disc)):
        if area.startswith(".") or not os.path.isdir(os.path.join(disc, area)):
            continue
        for version in sorted(os.listdir(os.path.join(disc, area))):
            path = os.path.join(disc, area, version, "items", "items.toml")
            if os.path.isfile(path) and is_written(path):
                found[area] = os.path.join(disc, area, version, "items")
    readme = os.path.join(disc, "README.md")
    named = re.findall(r"`([^`/]+)`", open(readme, encoding="utf-8").read()) if os.path.isfile(readme) else []
    order = ["USE"] + [a for a in named if a != "USE"] + sorted(found)
    seen = []
    for area in order:
        if area in found and area not in seen:
            seen.append(area)
    return [(area, found[area]) for area in seen]


def about_actions(about):
    """The actions that a foundational technique's `about` names: the command alone, or (kind, name) pairs."""
    command, _, rest = about.partition(", ")
    if not rest:
        return command, {("cmd", command)}
    actions = set()
    for part in rest.split(" and "):
        part = part.strip()
        if part.startswith("flag "):
            actions.add(("flag", part[5:]))
        elif part.startswith("rule key "):
            actions.add(("key", part[9:].split(".")[-1]))
        elif part.startswith("metavariable "):
            actions.add(("meta", part[13:]))
    return command, actions


def row_actions(run):
    """The subcommand of a row's command, and the flags, rule keys and metavariables in it."""
    argv = []
    for word in shlex.split(run):
        # `--inline-rules=RULE` is read as `--inline-rules RULE`.
        argv += word.split("=", 1) if word.startswith("--") and "=" in word else [word]
    if len(argv) < 2 or argv[0] != "ast-grep":
        return None, set()
    command = "ast-grep " + argv[1]
    actions = set()
    for word in argv[2:]:
        if word.startswith("-"):
            actions.add(("flag", word.split("=")[0]))
    for n, word in enumerate(argv):
        if n > 0 and argv[n - 1] == "--inline-rules":
            # A key follows "{", "[" or ",", with or without quotes, and a regular expression such as ^https?:// does not.
            actions |= {("key", key) for key in re.findall(r"[{\[,]\s*[\"']?([A-Za-z]+)[\"']?\s*:", word)}
        if n > 0 and argv[n - 1] in ("--inline-rules", "--pattern", "-p"):
            if "$$$" in word:
                actions.add(("meta", "$$$A"))
            if re.search(r"(?<!\$)\$[A-Z_]", word):
                actions.add(("meta", "$A"))
    return command, actions


def blame_days(path):
    """For each line of a file, counted from 1: the day of the last commit that changed it, and that commit.

    The day is the author's, in the author's own time zone, because a rebase keeps it. A line that is not
    committed yet is changed today, by the commit "work". Returns "shallow" in a shallow clone, where the
    oldest commit held is not the day that its lines changed, and None when git cannot say.
    """
    today = datetime.date.today()
    folder = os.path.dirname(os.path.abspath(path))
    try:
        shallow = subprocess.run(["git", "rev-parse", "--is-shallow-repository"], cwd=folder,
                                 capture_output=True, text=True, check=True).stdout.strip()
        out = subprocess.run(["git", "blame", "--root", "--line-porcelain", "--", os.path.basename(path)],
                             cwd=folder, capture_output=True, text=True, check=True).stdout
    except (OSError, subprocess.CalledProcessError):
        return None
    if shallow == "true":
        return "shallow"
    days, sha, stamp, line = {}, None, None, 0
    for text in out.splitlines():
        if re.match(r"^[0-9a-f]{40} ", text):
            sha, stamp = text.split()[0], None
        elif text.startswith("author-time "):
            stamp = int(text.split()[1])
        elif text.startswith("author-tz ") and stamp is not None:
            zone = text.split()[1]
            offset = (1 if zone[0] == "+" else -1) * (int(zone[1:3]) * 60 + int(zone[3:5]))
            stamp = datetime.datetime.fromtimestamp(stamp, datetime.timezone(datetime.timedelta(minutes=offset))).date()
        elif text.startswith("\t"):
            line += 1
            if set(sha) == {"0"}:
                days[line] = (today, "work")
            else:
                days[line] = (stamp if isinstance(stamp, datetime.date) else today, sha)
    return days


def item_lines(path):
    """For each technique of an items.toml, by its id, the number of the line that holds its `read`."""
    found, current = {}, None
    for n, text in enumerate(open(path, encoding="utf-8").read().splitlines(), 1):
        match = re.match(r'^id = "(.*)"$', text.strip())
        if match:
            current = match.group(1)
        elif text.startswith("read = ") and current:
            found[current] = n
    return found


def row_lines(path):
    """For each `[[row]]` block of a glossary, in order, the numbers of its lines."""
    blocks, current = [], None
    for n, text in enumerate(open(path, encoding="utf-8").read().splitlines(), 1):
        if text.strip() == "[[row]]":
            current = [n]
            blocks.append(current)
        elif current is not None:
            current.append(n)
    return blocks


def recorded_sums(file_path, root=ROOT):
    """Every SHA-256 sum that the bout of a kept text recorded for it: in the bout's run.json, for that file, and
    in each attempt's setup.json, for a file of that name. The bout is the folder under `runs/` whose name
    begins with a day."""
    full = os.path.abspath(file_path)
    runs = os.path.join(os.path.abspath(root), "runs")
    folder = os.path.dirname(full)
    while folder.startswith(runs + os.sep) and not re.match(r"^\d{4}-\d{2}-\d{2}-", os.path.basename(folder)):
        folder = os.path.dirname(folder)
    if not folder.startswith(runs + os.sep):
        return []
    sums = []
    run_json = os.path.join(folder, "run.json")
    if os.path.isfile(run_json):
        texts = json.load(open(run_json)).get("texts")
        for said in (texts.values() if isinstance(texts, dict) else []):
            if isinstance(said, dict) and os.path.normpath(os.path.join(folder, str(said.get("file", "")))) == full:
                sums.append(said.get("sha256"))
    for top, dirs, files in os.walk(folder):
        # An attempt that was set aside and made again is not what the bout handed.
        dirs[:] = [d for d in dirs if d != "superseded"]
        if "setup.json" in files:
            said = json.load(open(os.path.join(top, "setup.json"))).get("sums") or {}
            if os.path.basename(full) in said:
                sums.append(said[os.path.basename(full)])
    return sums


def bout_day(file_path):
    for part in file_path.replace("\\", "/").split("/"):
        match = re.match(r"^(\d{4}-\d{2}-\d{2})-", part)
        if match:
            return datetime.date.fromisoformat(match.group(1))
    return None


def build(items, text):
    out = notes.render([items[i] for i in text["items"]], text["title"])
    if text.get("lead"):
        head = f"# {text['title']}\n\n"
        out = head + text["lead"].strip() + "\n\n" + out[len(head):]
    return out.encode("utf-8")


def check_area(disc_name, area, where, earlier, say, root):
    """Check one hand-written area. `earlier` maps each area before it to its ids. Returns the faults and the texts."""
    wrong = 0

    def fault(message):
        nonlocal wrong
        say(f"WRONG {disc_name}/{area}: {message}")
        wrong += 1

    data = tomllib.load(open(os.path.join(where, "items.toml"), "rb"))
    items = data.get("item", [])
    ids, place = [], {}
    for n, item in enumerate(items):
        name = item.get("id", f"technique {n + 1}")
        for key in NEEDED:
            if key not in item:
                fault(f"{name} has no `{key}`")
        if ("probe_rows" in item) == ("no_row" in item):
            fault(f"{name} has {'both' if 'no_row' in item else 'neither of'} `probe_rows` and `no_row`")
        if "probe_rows" in item and "read" not in item:
            fault(f"{name} has rows and no `read`")
        if "no_row" in item and "read" in item:
            fault(f"{name} has `no_row` and a `read`")
        for key in sorted(set(item) - FIELDS):
            fault(f"{name} has a field that the format does not name: `{key}`")
        if name in place:
            fault(f"two techniques have the id {name}")
        place[name] = n
        ids.append(name)
    retired = {}
    for item in items:
        for target in item.get("mends", []):
            if isinstance(target, str):
                if target not in place:
                    fault(f"{item['id']} mends {target}, which is not in the file")
                else:
                    retired[target] = item.get("on")
    for n, item in enumerate(items):
        name = ids[n]
        for other in item.get("builds_on", []):
            if "/" in other:
                other_area, other_id = other.split("/", 1)
                if other_area not in earlier:
                    fault(f"{name} builds on {other}, and {other_area} is not an area before {area}")
                elif other_id not in earlier[other_area]:
                    fault(f"{name} builds on {other}, which is not in {other_area}")
            elif place.get(other, n) >= n:
                fault(f"{name} builds on {other}, which does not come before it")
        command, _, rest = item.get("about", "").partition(", ")
        if rest and not any(i.get("about") == command for i in items[:n]):
            fault(f"{name} is about `{command}`, and no technique before it is about `{command}` alone")
        for key in ("cut_from", "mends"):
            for target in item.get(key, []):
                if isinstance(target, dict):
                    guide = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(where))), target.get("guide", ""))
                    if not os.path.isfile(guide):
                        fault(f"{name}: its {key} names {target.get('guide')}, which is not there")
                    elif not re.search(rf"^{int(target.get('fact', 0))}\. ", open(guide, encoding="utf-8").read(), re.M):
                        fault(f"{name}: its {key} names fact {target.get('fact')} of {target.get('guide')}, which has none")
    # Two techniques share a name of rows only when one mends the other.
    by_rows = {}
    for item in items:
        if "probe_rows" in item:
            by_rows.setdefault(item["probe_rows"].casefold(), []).append(item["id"])
    for rows_name, owners in by_rows.items():
        if len(owners) > 1:
            pairs_ok = all(any(m == a for m in next(i for i in items if i["id"] == b).get("mends", []))
                           or any(m == b for m in next(i for i in items if i["id"] == a).get("mends", []))
                           for a, b in zip(owners, owners[1:]))
            if not pairs_ok:
                fault(f"{', '.join(owners)} share the rows {rows_name!r}, and none mends another")
    # The glossary.
    glossary = os.path.join(where, "ley.toml")
    rows = tomllib.load(open(glossary, "rb")).get("row", []) if os.path.isfile(glossary) else []
    if by_rows and not rows:
        fault("there is no glossary, ley.toml, beside items.toml")
    names = {r.get("name", "").casefold() for r in rows}
    for rows_name, owners in by_rows.items():
        if rows_name not in names:
            fault(f"{owners[0]}: no row of the glossary is named {rows_name!r}")
    for n, row in enumerate(rows, 1):
        if row.get("name", "").casefold() not in by_rows:
            fault(f"row {n} of the glossary, {row.get('name')!r}, is the rows of no technique")
        for key in ("since", "sha"):
            if key in row:
                fault(f"row {n} of the glossary has `{key}`: the technique's range says when it held")
    # What each row uses.
    action_of = {}
    for n, item in enumerate(items):
        if not item.get("builds_on"):
            command, actions = about_actions(item.get("about", ""))
            for action in actions:
                action_of.setdefault(action, n)
            action_of.setdefault(("cmd", command), n) if ("cmd", command) in actions else None
    for row in rows:
        owner = next((n for n, i in enumerate(items) if i.get("probe_rows", "").casefold() == row.get("name", "").casefold()), None)
        if owner is None or "run" not in row:
            continue
        command, actions = row_actions(row["run"])
        if command is None:
            continue
        if action_of.get(("cmd", command), owner + 1) > owner:
            fault(f"a row of {ids[owner]} runs `{command}`, whose technique does not come before it")
        for action in sorted(actions - PARTS.get(command, set())):
            at = action_of.get(action)
            if at is None:
                fault(f"a row of {ids[owner]} uses {action[0]} {action[1]}, which no technique of the area covers")
            elif at > owner:
                fault(f"a row of {ids[owner]} uses {action[0]} {action[1]}, whose technique {ids[at]} comes after it")
    # `read` against the technique's day, and the day its rows last changed.
    days = blame_days(glossary) if rows else None
    item_days = blame_days(os.path.join(where, "items.toml")) if rows else None
    read_lines = item_lines(os.path.join(where, "items.toml"))
    blocks = row_lines(glossary) if rows else []
    if days == "shallow":
        say(f"note {disc_name}/{area}: this is a shallow clone, so no `read` is held to the day its rows last changed")
    for item in items:
        if "read" not in item or item["id"] in retired:
            continue
        read_on = item["read"].get("on")
        if not isinstance(read_on, datetime.date) or not item["read"].get("by"):
            fault(f"{item['id']}: its `read` needs `by` and a day `on`")
            continue
        if isinstance(item.get("on"), datetime.date) and read_on < item["on"]:
            fault(f"{item['id']} was read on {read_on}, before its words were written on {item['on']}")
        if isinstance(days, dict):
            changed = [days[line] for row, lines in zip(rows, blocks)
                       if row.get("name", "").casefold() == item.get("probe_rows", "").casefold() for line in lines
                       if line in days]
            # A `read` changed in the same commit as the rows was made with them, whatever day a merge gives it.
            read_commit = item_days.get(read_lines.get(item["id"]), (None, None))[1] if isinstance(item_days, dict) else None
            late = [day for day, commit in changed if day > read_on and commit != read_commit]
            if late:
                fault(f"{item['id']} was read on {read_on}, and one of its rows changed on {max(late)}")
    # The texts.
    built = {}
    texts_path = os.path.join(where, "texts.toml")
    texts = tomllib.load(open(texts_path, "rb")).get("text", []) if os.path.isfile(texts_path) else []
    by_id = {item["id"]: item for item in items if "id" in item}
    for text in texts:
        label = text.get("name", "a text")
        for key in sorted(set(text) - TEXT_FIELDS):
            fault(f"text {label} has a field that the format does not name: `{key}`")
        missing = [i for i in text.get("items", []) if i not in by_id]
        if missing:
            fault(f"text {label}: no technique {', '.join(missing)}")
            continue
        rows_form = text.get("form") == "rows"
        if text.get("form") not in (None, "rows"):
            fault(f"text {label} has the form {text['form']!r}")
        if rows_form and not text.get("ley"):
            fault(f"text {label} is rows, and does not record the version of ley that made it")
        made = None if rows_form else build(by_id, text)
        for path in text.get("files", []):
            full = os.path.join(root, path)
            if not os.path.isfile(full):
                fault(f"text {label}: {path} is not there")
                continue
            held = open(full, "rb").read()
            if made is None:
                made = held
            if held != made:
                fault(f"text {label}: {path} is not " + ("the other files of the text" if rows_form else "the text built from its techniques"))
            sums = recorded_sums(full, root)
            if not sums:
                fault(f"text {label}: the bout of {path} records no sum for it")
            elif any(sum_ != hashlib.sha256(held).hexdigest() for sum_ in sums):
                fault(f"text {label}: {path} is not the SHA-256 sum that its bout recorded")
            day = bout_day(path)
            for technique in text.get("items", []):
                gone = retired.get(technique)
                if day and isinstance(gone, datetime.date) and day >= gone:
                    fault(f"text {label}: {path} was handed on {day}, and holds {technique}, retired on {gone}")
            built[path] = held
    return wrong, built, ids, sum(1 for i in items if "no_row" in i), len(items), len(rows)


def check(discs=os.path.join(ROOT, "discs"), say=print, root=ROOT):
    """Check every hand-written area under `discs`. Returns the faults, and the kept texts by path from `root`."""
    wrong, built, areas, techniques, rows, without = 0, {}, 0, 0, 0, 0
    for disc in sorted(os.listdir(discs)):
        disc_dir = os.path.join(discs, disc)
        if not os.path.isdir(disc_dir):
            continue
        earlier = {}
        for area, where in areas_in_order(disc_dir):
            w, b, ids, no_row, n_items, n_rows = check_area(disc, area, where, earlier, say, root)
            wrong, areas, techniques, rows, without = wrong + w, areas + 1, techniques + n_items, rows + n_rows, without + no_row
            built.update(b)
            earlier[area] = set(ids)
    if not wrong:
        say(f"{areas} hand-written areas, {techniques} techniques, {rows} rows: each as the format asks; "
            f"{without} techniques with no row; {len(built)} files of texts that bouts handed")
    return wrong, built


# Each made-up fault, the line of the area that it changes, and the words its report must hold.
GOOD_ITEMS = '''written = "by hand"

[[item]]
id = "base"
about = "ast-grep scan"
text = "Scan."
probe_rows = "scan"
read = { by = "a reader", on = 2999-01-01 }
by = "a writer"
on = 2026-12-15

[[item]]
id = "kind"
about = "ast-grep scan, rule key kind"
text = "Kind."
probe_rows = "kind"
read = { by = "a reader", on = 2999-01-01 }
by = "a writer"
on = 2026-12-15

[[item]]
id = "both"
about = "ast-grep scan, rule key kind and rule key pattern"
text = "Both."
no_row = "made up"
builds_on = ["base", "kind"]
by = "a writer"
on = 2026-12-15
cut_from = [{ guide = "A/1.0/items/g/facts.md", fact = 1 }]
'''
GOOD_ROWS = '''[[row]]
name = "scan"
run = "ast-grep scan --inline-rules '{id: r, language: js, rule: {pattern: f()}}' code"
shows = "each call"

[[row]]
name = "kind"
run = "ast-grep scan --inline-rules '{id: r, language: js, rule: {kind: number}}' code"
shows = "each number"
'''
MEND = '''
[[item]]
id = "kind-2"
about = "ast-grep scan, rule key kind"
text = "Kind, mended."
probe_rows = "kind"
read = { by = "a reader", on = 2999-01-01 }
by = "a writer"
on = 2026-12-15
mends = ["kind"]
'''
# A text that a made-up bout handed on 2026-12-21, with the sum that its run.json records.
TEXT = '''[[text]]
name = "t"
title = "T"
items = ["kind"]
files = ["runs/made-up/A/2026-12-21-bout/texts/t.md"]
'''
FAULTS = [
    ("no fault", None, None, None),
    ("a needed field is missing", "items", ('text = "Kind."\n', ""), "has no `text`"),
    ("a field the format does not name", "items", ('text = "Kind."\n', 'text = "Kind."\nnote = "x"\n'), "does not name: `note`"),
    ("two ids are the same", "items", ('id = "kind"', 'id = "base"'), "two techniques have the id base"),
    ("builds_on names a later technique", "items", ('builds_on = ["base", "kind"]', 'builds_on = ["later"]'), "does not come before it"),
    ("about's command comes later", "items", ('about = "ast-grep scan"\n', 'about = "ast-grep scan, rule key id"\n'), "no technique before it is about"),
    ("a guide's fact is not there", "items", ("fact = 1", "fact = 9"), "which has none"),
    ("probe_rows names no row", "items", ('probe_rows = "kind"', 'probe_rows = "kinds"'), "no row of the glossary is named"),
    ("a row belongs to no technique", "rows", ('name = "kind"', 'name = "other"'), "is the rows of no technique"),
    ("a row has since", "rows", ('shows = "each number"\n', 'shows = "each number"\nsince = 2026-12-01\n'), "has `since`"),
    ("a row uses a key of a later technique", "rows", ("{pattern: f()}", "{pattern: f(), kind: call_expression}"), "comes after it"),
    ("a row uses a key no technique covers", "rows", ("{kind: number}", "{kind: number, regex: x}"), "no technique of the area covers"),
    ("read before the words", "items", ("on = 2999-01-01 }\nby = \"a writer\"\non = 2026-12-15\n\n[[item]]\nid = \"both\"",
                                        "on = 2026-12-01 }\nby = \"a writer\"\non = 2026-12-15\n\n[[item]]\nid = \"both\""),
     "before its words were written"),
    ("read before a row changed", "items", ("on = 2999-01-01 }\nby = \"a writer\"\non = 2026-12-15\n\n[[item]]\nid = \"kind\"",
                                            "on = 2026-12-15 }\nby = \"a writer\"\non = 2026-12-15\n\n[[item]]\nid = \"kind\""),
     "one of its rows changed on"),
    ("both probe_rows and no_row", "items", ('no_row = "made up"\n', 'no_row = "made up"\nprobe_rows = "scan"\n'), "both"),
    ("neither probe_rows nor no_row", "items", ('no_row = "made up"\n', ""), "neither"),
    ("a row's metavariable that no technique covers", "rows", ("{pattern: f()}", "{pattern: f($A)}"), "uses meta $A"),
    ("a mending technique shares the rows of the one it mends", "items", ('\n[[item]]\nid = "both"', MEND + '\n[[item]]\nid = "both"'), None),
    ("two techniques share rows, and neither mends the other", "items",
     ('\n[[item]]\nid = "both"', MEND.replace('mends = ["kind"]\n', "") + '\n[[item]]\nid = "both"'), "share the rows"),
    ("builds_on names an area that is not before this one", "items", ('builds_on = ["base", "kind"]', 'builds_on = ["B/x"]'),
     "is not an area before"),
    ("a kept text built from its techniques", "text", None, None),
    ("a kept text that was changed", "text", ("Kind.\n", "Kind!\n"), "is not the text built from its techniques"),
    ("a kept text whose bout recorded another sum", "text", ("SUM", "0" * 64), "is not the SHA-256 sum"),
    ("a read changed in the same commit as its rows, on an earlier day", "same", None, None),
    ("a read changed in an earlier commit than its rows", "same", "apart", "one of its rows changed on 2026-12-20"),
    ("a text handed after a technique that it holds was retired", "text",
     ('\n[[item]]\nid = "both"', MEND + '\n[[item]]\nid = "both"'), "retired on"),
]


def selfcheck():
    failed = 0
    for label, part, change, expect in FAULTS:
        with tempfile.TemporaryDirectory() as tmp:
            area = os.path.join(tmp, "discs", "made-up", "A", "1.0", "items")
            os.makedirs(os.path.join(area, "g"))
            open(os.path.join(area, "g", "facts.md"), "w").write("# A guide\n\n1. A fact.\n")
            items, rows = GOOD_ITEMS, GOOD_ROWS
            if part == "items":
                assert change[0] in items, label
                items = items.replace(change[0], change[1], 1)
            elif part == "rows":
                assert change[0] in rows, label
                rows = rows.replace(change[0], change[1], 1)
            elif part == "text":
                bout = os.path.join(tmp, "runs", "made-up", "A", "2026-12-21-bout")
                os.makedirs(os.path.join(bout, "texts"))
                made = notes.render([{"text": "Kind."}], "T")
                sum_ = hashlib.sha256(made.encode("utf-8")).hexdigest()
                kept = made
                if change and change[0] == "SUM":
                    sum_ = change[1]
                elif change and change[0] in made:
                    kept = made.replace(change[0], change[1], 1)
                elif change:
                    items = items.replace(change[0], change[1], 1)
                open(os.path.join(bout, "texts", "t.md"), "w").write(kept)
                json.dump({"texts": {"t": {"file": "texts/t.md", "sha256": sum_, "bytes": len(kept)}}},
                          open(os.path.join(bout, "run.json"), "w"))
                open(os.path.join(area, "texts.toml"), "w").write(TEXT)
            open(os.path.join(area, "items.toml"), "w").write(items)
            open(os.path.join(area, "ley.toml"), "w").write(rows)
            # The techniques are committed on one made-up day, and the glossary on a later one, so that each
            # `read` can be compared with the day its rows last changed.
            # In the "same" cases, the `read` of kind says 2026-12-15, and the glossary is committed on 2026-12-20, in a
            # time zone west of UTC. The `read` goes in with the glossary, or in the commit before it.
            later = items
            if part == "same":
                later = items.replace('on = 2999-01-01 }\nby = "a writer"\non = 2026-12-15\n\n[[item]]\nid = "kind"',
                                      'on = 2026-12-15 }\nby = "a writer"\non = 2026-12-15\n\n[[item]]\nid = "kind"', 1)
                if change == "apart":
                    open(os.path.join(area, "items.toml"), "w").write(later)
            subprocess.run(["git", "init", "-q"], cwd=tmp, check=True, capture_output=True)
            for files, day in ((["."], "2026-12-10T12:00:00Z"), ([], "2026-12-20T23:30:00-08:00")):
                env = dict(os.environ, GIT_COMMITTER_DATE="2026-12-22T12:00:00Z", GIT_AUTHOR_DATE=day)
                if files:
                    open(os.path.join(area, "ley.toml"), "w").write("")
                else:
                    open(os.path.join(area, "ley.toml"), "w").write(rows)
                    open(os.path.join(area, "items.toml"), "w").write(later)
                subprocess.run(["git", "add", "-A"], cwd=tmp, check=True, capture_output=True)
                subprocess.run(["git", "-c", "user.name=selfcheck", "-c", "user.email=selfcheck@invalid", "commit", "-q",
                                "--allow-empty", "-m", day], cwd=tmp, check=True, env=env, capture_output=True)
            said = []
            wrong, _ = check(os.path.join(tmp, "discs"), said.append, tmp)
            ok = (wrong == 0) if expect is None else any(expect in line for line in said)
            if not ok:
                failed += 1
                print(f"FAILED: {label}: the check said {said}")
    print(f"selfcheck: {len(FAULTS) - failed} of {len(FAULTS)} made-up areas judged as they must be")
    return 1 if failed else 0


if __name__ == "__main__":
    if sys.argv[1:2] == ["selfcheck"]:
        sys.exit(selfcheck())
    if sys.argv[1:2] == ["check"]:
        wrong, _ = check(*(sys.argv[2:3] or []))
        sys.exit(1 if wrong else 0)
    sys.exit(__doc__.split("\n\n")[1])
