#!/usr/bin/env python3
"""Techniques: one note each, and the texts rendered from lists of notes, rebuilt from them.

    items.py convert [--out DIR] [--keep DIR]   make items.toml and texts.toml for each area
    items.py check [DIR]                        make them again and compare; rebuild every text and
                                                compare it with each file that holds it
    items.py text AREA NAME [DIR]               print one text, built from its techniques
    items.py selfcheck                          try the check on retired techniques, on made-up ones

DIR is where the areas are, `discs/babylon-lite` by default: `<area>/1.39/items/items.toml` and
`texts.toml`. The format, and why, is in `design/discs.md` under "Techniques".

A technique is one note, or one recipe, as a writer, merger, editor or mender left it. Two lists that
hold the same words hold the same technique: a merge that took a writer's note word for word adds a
record of that pass to the technique, and makes no new one. A note that was rewritten is a new technique, which
names the one it `mends`. A text is a title and a list of technique ids, in order; `bench/notes.py`
renders it, as it rendered every text a bout handed over.

`convert` reads the lists under `runs/` that SOURCES names, with the checkers' `CHECK.json` beside
the writers' lists and the tests in their `probes/`, and the techniques already in `--keep`. It keeps the id each
technique in `--keep` already has, and stops rather than lose one. It stops, too, at the first thing it takes
for granted that is not so: that a mended list holds its writer's notes in order, with only the marked
ones new; that each of the mend's tickets has its test; that each checker's verdicts judge each note of
its writer once; that a merge's `kind` follows from its sources. It writes nothing unless what it made
passes `check`.

`check` makes the techniques again, keeping their ids, and compares them with DIR byte for byte. Then it
builds each text and compares it with each file that holds it, and with the size and SHA-256 sum each
bout's `run.json` gives. It also fails when a bout handed a text on a later day than one of its techniques
was retired. It exits with 1 when anything differs.

Added 2026-12-01 by Claude Opus 5.5, for issue #5.
"""
import argparse
import datetime
import hashlib
import json
import os
import re
import sys
import tempfile
import tomllib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import notes  # noqa: E402
import written as hand  # noqa: E402

DISC = os.path.join(ROOT, "discs", "babylon-lite")
VERSION = "1.39"
RUNS = "runs"  # bench/runs until the move to discs, 2026-12-01
CAM, SCN, ANI = f"{RUNS}/babylon-lite/camera", f"{RUNS}/babylon-lite/scene", f"{RUNS}/babylon-lite/animation"


def day(text):
    return datetime.date.fromisoformat(text)


# Every list of notes there is, in the order they were made. Each entry: the list's file, who made
# it, the run it belongs to, the day, and what kind of list it is:
#   writer   a writer's list; each note is a new item
#   mended   a writer's list after a mender; notes marked `mended` are rewrites, the rest are the writer's
#   merge    a merge of writers' lists; a note is a writer's item, or a new one
#   edit     an editor's pass over a merge, with a test for each note by its place
#   mend     a mender's pass over a merge, or a list of rewrites alone, with tickets
# The camera writers who tested each note. The other three only read the code.
TESTED = ("fw-1", "fw-2", "fw-3")
CN, CU, MN = f"{CAM}/2026-11-15-camera-notes", f"{CAM}/2026-11-15-camera-union", f"{CAM}/2026-11-18-mended-notes"
SC, AN = f"{SCN}/2026-11-15-scene", f"{ANI}/2026-11-18-animation"
# The mend of #71: techniques that quoted the words of an error.
CW, SW = f"{CAM}/2026-12-31-error-words", f"{SCN}/2026-12-31-error-words"
CT = f"{CAM}/2027-01-02-target-note"
SOURCES = {
    "camera": (
        [(f"{CN}/writers/fw-{n}/facts.json", f"fw-{n}", CN, day("2026-11-15"), "writer") for n in range(1, 7)]
        + [(f"{CN}/writers/fw-{n}/facts-mended.json", "mender", CN, day("2026-11-15"), "mended") for n in range(1, 4)]
        + [(f"{CU}/merge/facts.json", "merger", CU, day("2026-11-15"), "merge"),
           # The edit's README: written on 2026-11-17, and handed to no subject.
           (f"{CU}/edit/facts.json", "editor", CU, day("2026-11-17"), "edit"),
           (f"{MN}/mend/facts.json", "mender", MN, day("2026-11-18"), "mend"),
           (f"{CW}/mend/facts.json", "words-mender", CW, day("2026-12-31"), "mend"),
           (f"{CT}/mend/facts.json", "target-mender", CT, day("2027-01-02"), "mend")]),
    "scene": (
        [(f"{SC}/writers/fw-{n}/facts.json", f"fw-{n}", SC, day("2026-11-15"), "writer") for n in range(7, 11)]
        + [(f"{SC}/writers/fw-{n}/facts-mended.json", "mender", SC, day("2026-11-15"), "mended") for n in range(7, 11)]
        + [(f"{SW}/mend/facts.json", "words-mender", SW, day("2026-12-31"), "mend")]),
    "animation": (
        [(f"{AN}/notes/an-{n}/facts.json", f"an-{n}", AN, day("2026-11-18"), "writer") for n in range(1, 4)]
        + [(f"{AN}/notes/merged/facts.json", "merger", AN, day("2026-11-18"), "merge")]),
}

# Every text a run handed over: its name, the list it was rendered from and how many of its notes,
# and each file that holds it. The title is the file's own first line.
TEXTS = {
    "camera": (
        [(f"tested-{n}", f"{CN}/writers/fw-{n}/facts.json", None, [f"{CN}/texts/tested-{n}.md"]) for n in range(1, 4)]
        + [(f"mended-{n}", f"{CN}/writers/fw-{n}/facts-mended.json", None,
            [f"{CN}/texts/mended-{n}.md", f"{CU}/texts/mended-{n}.md"]) for n in range(1, 4)]
        + [(f"mended-top10-{n}", f"{CN}/writers/fw-{n}/facts-mended.json", 10,
            [f"{CN}/texts/mended-top10-{n}.md", f"{CU}/texts/mended-top10-{n}.md"]) for n in range(1, 4)]
        + [(f"read-{n}", f"{CN}/writers/fw-{n + 3}/facts.json", None, [f"{CN}/texts/read-{n}.md"]) for n in range(1, 4)]
        + [("union", f"{CU}/merge/facts.json", None,
            [f"{CU}/texts/union.md", f"{CAM}/2026-11-16-one-shot/texts/union.md",
             f"{CAM}/2026-11-16-small-screen/texts/union.md", f"{CAM}/2026-11-17-effort-ladder/texts/union.md"]),
           ("union-top10", f"{CU}/merge/facts.json", 10, [f"{CU}/texts/union-top10.md"]),
           ("union-top25", f"{CU}/merge/facts.json", 25, [f"{CU}/texts/union-top25.md"]),
           ("mended", f"{MN}/mend/facts.json", None, [f"{MN}/texts/mended.md"]),
           # Rendered by the editor, and handed to no subject: the edit's README says so.
           ("edited", f"{CU}/edit/facts.json", None, [f"{CU}/edit/edited.md"])]),
    "scene": (
        [(f"notes-{n}", f"{SC}/writers/fw-{n + 6}/facts-mended.json", None,
          [f"{SC}/texts/notes-{n}.md", f"{SCN}/2026-11-16-known-case/texts/notes-{n}.md"]) for n in (1, 2)]
        + [(f"recipes-{n}", f"{SC}/writers/fw-{n + 8}/facts-mended.json", None,
            [f"{SC}/texts/recipes-{n}.md", f"{SCN}/2026-11-16-known-case/texts/recipes-{n}.md"]) for n in (1, 2)]),
    "animation": [
        ("one", f"{AN}/notes/an-3/facts.json", None, [f"{AN}/notes/one.md"]),
        ("merged", f"{AN}/notes/merged/facts.json", None, [f"{AN}/notes/merged/merged.md"]),
    ],
}

FIELDS = ("id", "text", "goal", "steps", "without", "about", "probes", "fails_if", "seen_at",
          "checked", "checked_why", "by", "run", "on", "mends", "notes")
MERGED = ("by", "run", "on", "from", "votes")


def words(record):
    """What makes two records the same technique: the words a reader is handed."""
    if "goal" in record:
        return ("recipe", record["goal"], record["steps"], tuple(record.get("without", [])))
    return ("note", record["text"])


def short(writer):
    return writer.replace("-", "")


class Area:
    def __init__(self, name, kept):
        self.name = name
        self.kept = kept         # words -> id, from the items already written: an id is never changed
        self.items = []          # in the order they were made
        self.by_words = {}       # words -> item
        self.by_id = {}
        self.writer_ids = {}     # "fw-1:n01" or ("an-1", 1) -> the item a later pass read for that note
        self.lists = {}          # a list's file -> the item ids it holds, in its order
        self.counts = {}         # a merge's file -> where its notes' words came from

    def new_id(self, proposed, item):
        """The id a technique already has, or a new one that no technique has had."""
        if words(item) in self.kept:
            return self.kept[words(item)]
        taken = set(self.by_id) | set(self.kept.values())
        item_id, n = proposed, 2
        while item_id in taken:
            item_id, n = f"{proposed}-{n}", n + 1
        return item_id

    def add(self, item, proposed):
        item["id"] = self.new_id(proposed, item)
        if item["id"] in self.by_id:
            sys.exit(f"items.py: two items of {self.name} would be {item['id']}")
        self.items.append(item)
        self.by_id[item["id"]] = item
        self.by_words[words(item)] = item
        return item

    def first_writer(self, item_id):
        item = self.by_id[item_id]
        while item.get("mends"):
            item = self.by_id[item["mends"]]
        return item["by"]

    def probe(self, item, path):
        if not os.path.isfile(os.path.join(ROOT, path)):
            sys.exit(f"items.py: {item['id']}: its test {path} is not there")
        held = item.setdefault("probes", [])
        if path not in held:
            held.append(path)


def record_fields(record, item):
    for key in ("text", "goal", "steps", "without", "about", "fails_if"):
        if key in record:
            item[key] = record[key]


def animation_stems(lists):
    """Test names that stand behind one note and no other. A writer's note of the animation is named by
    its test's file alone where the name is one of these, and by the writer and the name where it is not."""
    seen = {}
    for path, *_ in lists:
        for record in json.load(open(os.path.join(ROOT, path))):
            seen.setdefault(record["probe"].removesuffix(".test.ts"), set()).add(words(record))
    return {stem for stem, kinds in seen.items() if len(kinds) == 1}


def kept_ids(directory, name):
    path = os.path.join(directory, name, VERSION, "items", "items.toml")
    if not os.path.isfile(path):
        return {}
    return {words(item): item["id"] for item in tomllib.load(open(path, "rb"))["item"]}


def convert_area(name, kept):
    area = Area(name, kept)
    sources = SOURCES[name]
    stems = animation_stems([s for s in sources if s[4] == "writer"]) if name == "animation" else set()
    writer_records = {}
    for path, by, run, on, kind in sources:
        records = json.load(open(os.path.join(ROOT, path)))
        held = []
        base = os.path.dirname(path)
        run_name = os.path.basename(run)
        if kind == "mend":
            # A ticket's letter is on each note it made. The note that names the words it rewrote
            # gives the ticket's `mends`, and a ticket split in two gives it to both halves. The words of a
            # recipe are its goal, its steps and its `without`, so there `was` holds those three.
            was_of = {}
            for record in records:
                if record.get("mended") and record.get("was"):
                    was = area.by_words.get(words(record["was"]) if isinstance(record["was"], dict) else ("note", record["was"]))
                    if not was:
                        sys.exit(f"items.py: {path}: ticket {record['mended']} rewrote words that are no item's")
                    was_of[record["mended"]] = was["id"]
            tickets_used = set()
        counts = {"a writer's note": 0, "a mender's rewrite": 0, "new": 0}
        if kind == "mended" and len(records) != len(writer_records[f"{base}/facts.json"]):
            sys.exit(f"items.py: {path} holds {len(records)} notes, and its writer's list {len(writer_records[f'{base}/facts.json'])}")
        for place, record in enumerate(records, 1):
            known = area.by_words.get(words(record))
            if kind == "writer":
                if known:
                    sys.exit(f"items.py: {path} note {place} has the words of {known['id']}, which a writer gave before")
                if "id" in record:
                    proposed = f"{short(by)}-{record['id']}"
                else:
                    stem = record["probe"].removesuffix(".test.ts")
                    proposed = stem if stem in stems else f"{short(by)}-{stem}"
                item = {}
                record_fields(record, item)
                if "from" in record:
                    item["seen_at"] = record["from"]
                item.update(by=by, run=run_name, on=on)
                area.add(item, proposed)
                if "probe" in record:
                    area.probe(item, f"{base}/probes/{record['probe']}")
                area.writer_ids[f"{by}:{record['id']}" if "id" in record else (by, place)] = item["id"]
                held.append(item["id"])
            elif kind == "mended":
                writer = os.path.basename(base)
                original = area.lists[f"{base}/facts.json"][place - 1]
                if record.get("id") != writer_records[f"{base}/facts.json"][place - 1].get("id"):
                    sys.exit(f"items.py: {path} note {place} is not in the place of {writer}'s note of that id")
                if record.get("mended"):
                    if known:
                        sys.exit(f"items.py: {path} note {place} is marked mended, and has the words of {known['id']}")
                    item = {}
                    record_fields(record, item)
                    item.update(by=by, run=run_name, on=on, mends=original)
                    area.add(item, f"{original}-mended")
                    # The run's README says the mender extended the writer's test, so the file tests the rewrite.
                    old = area.by_id[original]
                    test = f"{base}/probes/{record['probe']}"
                    if test in old.get("probes", []):
                        old["probes"].remove(test)
                        if not old["probes"]:
                            del old["probes"]
                    area.probe(item, test)
                    # A later pass that names this note read the rewrite.
                    area.writer_ids[f"{writer}:{record['id']}"] = item["id"]
                    held.append(item["id"])
                else:
                    if not known or known["id"] != original:
                        sys.exit(f"items.py: {path} note {place} is not marked mended, and is not {writer}'s note {place}")
                    held.append(original)
            else:
                sources_of = []
                for f in record.get("from", []):
                    key = f if isinstance(f, str) else (f["writer"], f["n"])
                    if key not in area.writer_ids:
                        sys.exit(f"items.py: {path} note {place} names {key}, which is no writer's note read so far")
                    sources_of.append(area.writer_ids[key])
                if known:
                    item = known
                    counts["a mender's rewrite" if item.get("mends") else "a writer's note"] += 1
                    if "about" in record and "about" in item and record["about"] != item["about"]:
                        sys.exit(f"items.py: {path} note {place} has {item['id']}'s words, and is about another file")
                else:
                    counts["new"] += 1
                    item = {}
                    record_fields(record, item)
                    item.update(by=by, run=run_name, on=on)
                    if kind == "mend" and record.get("mended") in was_of:
                        item["mends"] = was_of[record["mended"]]
                    area.add(item, f"{kind}-{place:02d}" if kind != "merge" else f"merged-{place:02d}")
                if "kind" in record and sources_of:
                    # `kind` is not kept: it is "tested" when a writer who tested gave one of the sources.
                    tested = any(area.first_writer(i) in TESTED for i in sources_of)
                    if record["kind"] != ("tested" if tested else "read"):
                        sys.exit(f"items.py: {path} note {place} is of kind {record['kind']}, and its writers say otherwise")
                if sources_of:
                    item.setdefault("merged", []).append(
                        {"by": by, "run": run_name, "on": on, "from": sources_of, "votes": record["votes"]})
                if kind == "merge" and "probe" in record:
                    area.probe(item, f"{base}/probes/{record['probe']}")
                if kind == "edit":
                    area.probe(item, f"{base}/probes/{place:02d}.test.ts")
                    said = [f"{key}: {record[key]}" for key in ("edited", "check2", "check3") if key in record]
                    if said:
                        item.setdefault("notes", []).extend(said)
                if kind == "mend" and record.get("mended"):
                    tickets_used.add(record["mended"])
                    area.probe(item, f"{base}/probes/ticket-{record['mended']}.test.ts")
                held.append(item["id"])
        if kind == "writer":
            writer_records[path] = records
            check = os.path.join(ROOT, base, "CHECK.json")
            if os.path.isfile(check):
                verdicts = json.load(open(check))
                ids = [r.get("id") for r in records]
                if sorted(v["id"] for v in verdicts) != sorted(ids):
                    sys.exit(f"items.py: {base}/CHECK.json does not judge each note of {path} once")
                for verdict in verdicts:
                    item = area.by_id[held[ids.index(verdict["id"])]]
                    item.update(checked=verdict["verdict"], checked_why=verdict["why"])
        if kind == "mend":
            tickets = {f.removeprefix("ticket-").removesuffix(".test.ts")
                       for f in os.listdir(os.path.join(ROOT, base, "probes")) if f.startswith("ticket-")}
            if tickets != tickets_used:
                sys.exit(f"items.py: {path}: the tickets' tests {sorted(tickets)} and the tickets on notes {sorted(tickets_used)} differ")
        if kind in ("merge", "edit", "mend"):
            area.counts[path] = counts
        area.lists[path] = held
    gone = set(kept.values()) - set(area.by_id)
    if gone:
        sys.exit(f"items.py: {name}: these items would be gone: {', '.join(sorted(gone))}")
    texts = []
    for text_name, source, top, files in TEXTS[name]:
        title = open(os.path.join(ROOT, files[0]), encoding="utf-8").readline().removeprefix("# ").rstrip("\n")
        if source not in area.lists:
            sys.exit(f"items.py: the text {text_name} is rendered from {source}, which SOURCES does not read")
        ids = area.lists[source][:top] if top else area.lists[source]
        texts.append({"name": text_name, "title": title, "items": ids, "files": files})
    return area, texts


# ---- TOML, written by hand: the standard library reads it and does not write it.

def toml_string(value):
    if "\n" in value and "'''" not in value and not value.endswith("'") and not re.search(r"[\x00-\x08\x0b-\x1f\x7f]", value):
        return "'''\n" + value + "'''"
    out = ['"']
    for ch in value:
        if ch == "\\":
            out.append("\\\\")
        elif ch == '"':
            out.append('\\"')
        elif ch == "\n":
            out.append("\\n")
        elif ch == "\t":
            out.append("\\t")
        elif ord(ch) < 0x20 or ord(ch) == 0x7f:
            out.append(f"\\u{ord(ch):04x}")
        else:
            out.append(ch)
    out.append('"')
    return "".join(out)


def toml_value(value):
    if isinstance(value, str):
        return toml_string(value)
    if isinstance(value, datetime.date):
        return value.isoformat()
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, list):
        if not value:
            return "[]"
        return "[\n" + "".join(f"    {toml_value(v)},\n" for v in value) + "]"
    raise TypeError(value)


def toml_tables(name, tables, keys, head, nested=None):
    """Each table as `[[name]]`, its keys in the order given. A nested list of tables, as a technique's
    `merged`, comes after the keys, each as `[[name.key]]`."""
    out = [head]
    for table in tables:
        out.append(f"[[{name}]]")
        for key in keys:
            if key in table:
                out.append(f"{key} = {toml_value(table[key])}")
        inner_key, inner_keys = nested or (None, ())
        for inner in table.get(inner_key, []) if inner_key else []:
            out.append(f"[[{name}.{inner_key}]]")
            out += [f"{key} = {toml_value(inner[key])}" for key in inner_keys if key in inner]
            if set(inner) - set(inner_keys):
                raise KeyError(set(inner) - set(inner_keys))
        extra = set(table) - set(keys) - {inner_key}
        if extra:
            raise KeyError(extra)
        out.append("")
    return "\n".join(out)


def written(area, texts):
    items_head = (f"# The items of Babylon Lite's {area.name} code, at {VERSION}: one note or recipe each.\n"
                  "# Made by `bench/items.py convert` from the runs' lists; `design/discs.md` says what each field is.\n")
    texts_head = (f"# The texts rendered from lists of notes about Babylon Lite's {area.name} code, each built from items.\n"
                  "# `bench/items.py check` rebuilds each, and compares it with every file that holds it.\n")
    items = toml_tables("item", area.items, FIELDS, items_head, nested=("merged", MERGED))
    texts_text = toml_tables("text", texts, ("name", "title", "items", "files"), texts_head)
    # What is written must read back as exactly what was meant.
    for text, key, data in ((items, "item", area.items), (texts_text, "text", texts)):
        if tomllib.loads(text)[key] != data:
            sys.exit(f"items.py: the TOML written for {area.name}'s {key}s does not read back the same")
    return items, texts_text


def load(directory, area):
    where = os.path.join(directory, area, VERSION, "items")
    for file in ("items.toml", "texts.toml"):
        if not os.path.isfile(os.path.join(where, file)):
            sys.exit(f"items.py: {os.path.join(where, file)} is not there")
    items = tomllib.load(open(os.path.join(where, "items.toml"), "rb"))["item"]
    texts = tomllib.load(open(os.path.join(where, "texts.toml"), "rb"))["text"]
    return {item["id"]: item for item in items}, texts


def build(items, text):
    return notes.render([items[i] for i in text["items"]], text["title"]).encode("utf-8")


def convert_all(keep):
    """{area: (area, texts, items.toml's text, texts.toml's text)}, keeping the ids the techniques in `keep` have."""
    made = {}
    for name in SOURCES:
        area, texts = convert_area(name, kept_ids(keep, name))
        made[name] = (area, texts) + written(area, texts)
    return made


def handed_late(items, texts):
    """Each text that a bout handed on a later day than one of its techniques was retired. A technique is retired
    on the day of the technique that mends it. The same day passes: some camera texts of 2026-11-15 hold notes
    that were mended that day, after the text was handed."""
    retired = {}
    for item in items:
        if "mends" in item:
            retired[item["mends"]] = min(item["on"], retired.get(item["mends"], item["on"]))
    faults = []
    for text in texts:
        for path in text["files"]:
            handed = hand.bout_day(path)
            for technique in text["items"]:
                if technique in retired and handed and handed > retired[technique]:
                    faults.append(f"{path} was handed on {handed}, and holds {technique}, retired on {retired[technique]}")
    return faults


def selfcheck():
    """Try `handed_late` on made-up techniques and texts."""
    old, new = {"id": "old"}, {"id": "new", "mends": "old", "on": day("2026-01-02")}
    again = {"id": "again", "mends": "old", "on": day("2026-01-04")}
    cases = [
        ("a text of a later day holds a retired technique", [old, new], "2026-01-03", ["old"], 1),
        ("a text of the same day holds it", [old, new], "2026-01-02", ["old"], 0),
        ("a text of an earlier day holds it", [old, new], "2026-01-01", ["old"], 0),
        ("a text of a later day holds the one that mends it", [old, new], "2026-01-03", ["new"], 0),
        ("no technique mends it", [old], "2026-01-03", ["old"], 0),
        ("two techniques mend it, and the first counts", [old, new, again], "2026-01-03", ["old"], 1),
    ]
    wrong = 0
    for name, items, handed, held, expected in cases:
        found = handed_late(items, [{"files": [f"runs/t/a/{handed}-x/texts/x.md"], "items": held}])
        wrong += len(found) != expected
        print(f"{'ok  ' if len(found) == expected else 'WRONG'} {name}")
    print(f"{len(cases) - wrong} of {len(cases)} made-up cases as they must be")
    return 1 if wrong else 0


def check(directory, quiet=False):
    say = (lambda line: None) if quiet else print
    wrong, count, built = 0, 0, {}
    # The items are what `convert` makes from the runs' lists, and nothing else: made again, keeping
    # their ids, they must be the same files, byte for byte.
    for name, (_, _, items_text, texts_text) in convert_all(directory).items():
        for file, text in (("items.toml", items_text), ("texts.toml", texts_text)):
            path = os.path.join(directory, name, VERSION, "items", file)
            if not os.path.isfile(path) or open(path, encoding="utf-8").read() != text:
                say(f"WRONG {os.path.relpath(path, ROOT)}: it is not what `items.py convert` makes now")
                wrong += 1
    for area in SOURCES:
        items, texts = load(directory, area)
        for text in texts:
            missing = [i for i in text["items"] if i not in items]
            if missing:
                say(f"WRONG {area}/{text['name']}: no item {', '.join(missing)}")
                wrong += 1
                continue
            made = build(items, text)
            for path in text["files"]:
                count += 1
                built[path] = made
                held = open(os.path.join(ROOT, path), "rb").read()
                if held != made:
                    say(f"WRONG {area}/{text['name']}: built from its items, it is not {path}")
                    wrong += 1
        for fault in handed_late(items.values(), texts):
            say(f"WRONG {area}: {fault}")
            wrong += 1
        for item in items.values():
            for path in item.get("probes", []):
                if not os.path.isfile(os.path.join(ROOT, path)):
                    say(f"WRONG {area}/{item['id']}: its test {path} is not there")
                    wrong += 1
    # The techniques that are written by hand, as ast-grep's, are checked by `written.py`. Its texts of sentences
    # are built from their techniques, and its texts of rows are held as they were handed; both count as built here,
    # so a bout of a hand-written area may keep them under texts/ and name them in its run.json, wherever it is.
    # (Added 2026-12-15 by Claude Opus 5.5, for #49.)
    hand_wrong, hand_built = hand.check(say=say)
    wrong += hand_wrong
    for path, made in hand_built.items():
        built[path] = made
    # A run that is of no one target, under runs/_across or runs/_bench, may hand over a text that is not about
    # a disc's target, as a glossary of a made-up project. Its run.json then says what made it, in the text's
    # key "made". Such a text is built from no items. It is held to the size and sum its run.json records, and
    # to nothing else. A run of a target has no such leave: its texts are built from the target's items.
    own, by_made = {}, set()
    apart = tuple(os.path.join(ROOT, RUNS, name) + os.sep for name in ("_across", "_bench"))
    for run_json in sorted(os.path.join(d, "run.json") for d in run_dirs() if os.path.isfile(os.path.join(d, "run.json"))):
        handed = json.load(open(run_json)).get("texts")
        for key, said in (handed.items() if isinstance(handed, dict) else []):
            if (isinstance(said, dict) and isinstance(said.get("made"), str) and said["made"].strip()
                    and str(said.get("file", "")).endswith(".md") and os.path.abspath(run_json).startswith(apart)):
                full = os.path.normpath(os.path.join(os.path.dirname(run_json), said["file"]))
                path = os.path.relpath(full, ROOT)
                if path in built or not os.path.abspath(full).startswith(apart):
                    continue
                name = os.path.relpath(run_json, ROOT)
                own[path] = name
                by_made.add((name, key))
                if not os.path.isfile(os.path.join(ROOT, path)):
                    say(f"WRONG {name}: its text {key}, {path}, is not there")
                    wrong += 1
                    continue
                held = open(os.path.join(ROOT, path), "rb").read()
                if (hashlib.sha256(held).hexdigest(), len(held)) != (said.get("sha256"), said.get("bytes")):
                    say(f"WRONG {name}: its text {key}, {path}, is not the size and sum it records")
                    wrong += 1
    # Every other text a run keeps under texts/ is one of the texts built here.
    kept = {os.path.relpath(os.path.join(d, "texts", f), ROOT) for d in run_dirs()
            if os.path.isdir(os.path.join(d, "texts")) for f in os.listdir(os.path.join(d, "texts")) if f.endswith(".md")}
    for path in sorted(kept - set(built) - set(own)):
        say(f"WRONG {path}: a run handed it over, and no text here is built to it")
        wrong += 1
    # Each run's run.json says which texts it handed over, with their size and SHA-256 sum: each such
    # text must be one of these, and built to that size and sum.
    recorded = 0
    for run_json in sorted(os.path.join(d, "run.json") for d in run_dirs() if os.path.isfile(os.path.join(d, "run.json"))):
        handed = json.load(open(run_json)).get("texts")
        for key, said in (handed.items() if isinstance(handed, dict) else []):
            if not (isinstance(said, dict) and str(said.get("file", "")).endswith(".md")):
                continue
            path = os.path.relpath(os.path.normpath(os.path.join(os.path.dirname(run_json), said["file"])), ROOT)
            name = os.path.relpath(run_json, ROOT)
            if (name, key) in by_made:
                continue
            if path not in built:
                say(f"WRONG {name}: its text {key}, {path}, is built from no items here")
                wrong += 1
                continue
            recorded += 1
            made = built[path]
            if (hashlib.sha256(made).hexdigest(), len(made)) != (said.get("sha256"), said.get("bytes")):
                say(f"WRONG {name}: its text {key} is not, built from items, the size and sum it records")
                wrong += 1
    say(f"{count} files, every one the same, byte for byte, as its text built from items; "
          f"{recorded} texts named in a run.json, every one of the size and SHA-256 sum it gives"
          + (f"; {len(own)} more that a run made for itself and no item builds, each of the size and sum its run.json gives"
             if own else "") if not wrong
          else f"{wrong} WRONG")
    return 1 if wrong else 0


def run_dirs():
    """Every bout: `runs/<target>/<area>/<run>`, and `runs/_across/<run>` and `runs/_bench/<run>`."""
    import glob
    found = glob.glob(os.path.join(ROOT, RUNS, "[!_]*", "*", "*")) + glob.glob(os.path.join(ROOT, RUNS, "_*", "*"))
    return sorted(d for d in found if os.path.isdir(d))


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    one = sub.add_parser("convert")
    one.add_argument("--out", default=DISC)
    one.add_argument("--keep", default=DISC, help="keep the ids of the techniques here (default: the discs)")
    two = sub.add_parser("check")
    two.add_argument("dir", nargs="?", default=DISC)
    sub.add_parser("selfcheck", help="try the check on retired techniques, on made-up ones")
    three = sub.add_parser("text")
    three.add_argument("area")
    three.add_argument("name")
    three.add_argument("dir", nargs="?", default=DISC)
    args = parser.parse_args()
    if args.command == "selfcheck":
        sys.exit(selfcheck())
    if args.command == "convert":
        made = convert_all(args.keep)
        # What is made is checked in a directory of its own first: nothing is written to --out unless
        # every text built from the new items is still each file that holds it.
        with tempfile.TemporaryDirectory() as tmp:
            for name, (_, _, items_text, texts_text) in made.items():
                os.makedirs(os.path.join(tmp, name, VERSION, "items"))
                for file, text in (("items.toml", items_text), ("texts.toml", texts_text)):
                    with open(os.path.join(tmp, name, VERSION, "items", file), "w", encoding="utf-8") as f:
                        f.write(text)
            if check(tmp, quiet=True):
                sys.exit("items.py: what convert made does not pass `check`; nothing was written")
        for name, (area, texts, items_text, texts_text) in made.items():
            where = os.path.join(args.out, name, VERSION, "items")
            os.makedirs(where, exist_ok=True)
            for file, text in (("items.toml", items_text), ("texts.toml", texts_text)):
                with open(os.path.join(where, file), "w", encoding="utf-8") as f:
                    f.write(text)
            probed = sum(1 for i in area.items if "probes" in i)
            checked = sum(1 for i in area.items if "checked" in i)
            print(f"{name}: {len(area.items)} items, {probed} with a test, {checked} with a checker's verdict; "
                  f"{len(texts)} texts")
            for path, counts in area.counts.items():
                print(f"    {os.path.relpath(path, RUNS)}: " + ", ".join(f"{n} {what}" for what, n in counts.items()))
        sys.exit(check(args.out))
    if args.command == "check":
        sys.exit(check(args.dir))
    items, texts = load(args.dir, args.area)
    text = next((t for t in texts if t["name"] == args.name), None)
    if not text:
        sys.exit(f"items.py: {args.area} has no text {args.name}")
    sys.stdout.buffer.write(build(items, text))


if __name__ == "__main__":
    main()
