#!/usr/bin/env python3
"""Items: one note each, and the texts handed to subjects, rebuilt from them.

    items.py convert [--out DIR]   make items.toml and texts.toml for each area from the runs' notes
    items.py check [DIR]           rebuild every text from its items, and compare it with each file
                                   a run handed over, byte for byte
    items.py text AREA NAME [DIR]  print one text, built from its items

DIR is where the areas are, `discs/babylon-lite` by default: `<area>/1.39/items/items.toml` and
`texts.toml`. The format, and why, is in `design/discs.md` under "Items".

An item is one note, or one recipe, as a writer, merger, editor or mender left it. Two lists that
hold the same words hold the same item: a merge that took a writer's note word for word adds whose
notes it merged to that item, and makes no new one. A note that was rewritten is a new item, which
names the one it `mends`. A text is a title and a list of item ids, in order; `bench/notes.py`
renders it, as it rendered every text a run handed over.

`convert` reads the lists under `bench/runs` that SOURCES names, and nothing else. It checks, as it
goes, what it takes for granted: that a merge's votes count its distinct writers, that a mended
list holds its writer's notes but the ones it marks, that a rewrite's old words are an item's. It
stops at the first thing that is not so. `check` exits with 1 when a text differs from a file.

Added 2026-12-01 by Claude Opus 5.5, for issue #5.
"""
import argparse
import datetime
import hashlib
import json
import os
import re
import sys
import tomllib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import notes  # noqa: E402

DISC = os.path.join(ROOT, "discs", "babylon-lite")
VERSION = "1.39"
RUNS = "bench/runs"


def day(text):
    return datetime.date.fromisoformat(text)


# Every list of notes there is, in the order they were made. Each entry: the list's file, who made
# it, the run it belongs to, the day, and what kind of list it is:
#   writer   a writer's list; each note is a new item
#   mended   a writer's list after a mender; notes marked `mended` are rewrites, the rest are the writer's
#   merge    a merge of writers' lists; a note is a writer's item, or a new one
#   edit     an editor's pass over a merge, with a test for each note by its place
#   mend     a mender's pass over a merge, with tickets
CN, CU, MN = f"{RUNS}/2026-11-15-camera-notes", f"{RUNS}/2026-11-15-camera-union", f"{RUNS}/2026-11-18-mended-notes"
SC, AN = f"{RUNS}/2026-11-15-scene", f"{RUNS}/2026-11-18-animation"
SOURCES = {
    "camera": (
        [(f"{CN}/writers/fw-{n}/facts.json", f"fw-{n}", CN, day("2026-11-15"), "writer") for n in range(1, 7)]
        + [(f"{CN}/writers/fw-{n}/facts-mended.json", "mender", CN, day("2026-11-15"), "mended") for n in range(1, 4)]
        + [(f"{CU}/merge/facts.json", "merger", CU, day("2026-11-15"), "merge"),
           # The edit's README: written on 2026-11-17, and handed to no subject.
           (f"{CU}/edit/facts.json", "editor", CU, day("2026-11-17"), "edit"),
           (f"{MN}/mend/facts.json", "mender", MN, day("2026-11-18"), "mend")]),
    "scene": (
        [(f"{SC}/writers/fw-{n}/facts.json", f"fw-{n}", SC, day("2026-11-15"), "writer") for n in range(7, 11)]
        + [(f"{SC}/writers/fw-{n}/facts-mended.json", "mender", SC, day("2026-11-15"), "mended") for n in range(7, 11)]),
    "animation": (
        [(f"{AN}/notes/an-{n}/facts.json", f"an-{n}", AN, day("2026-11-18"), "writer") for n in range(1, 4)]
        + [(f"{AN}/notes/merged/facts.json", "merger", AN, day("2026-11-18"), "merge")]),
}

# The mend's tests, as `mend/MEND.md` gives them: the note's place in the list (from 1), and its test.
MEND_PROBES = {5: "ticket-e", 10: "ticket-a", 14: "ticket-b", 37: "ticket-c", 38: "ticket-d", 39: "ticket-f", 43: "ticket-g"}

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
            [f"{CU}/texts/union.md", f"{RUNS}/2026-11-16-one-shot/texts/union.md",
             f"{RUNS}/2026-11-16-small-screen/texts/union.md", f"{RUNS}/2026-11-17-effort-ladder/texts/union.md"]),
           ("union-top10", f"{CU}/merge/facts.json", 10, [f"{CU}/texts/union-top10.md"]),
           ("union-top25", f"{CU}/merge/facts.json", 25, [f"{CU}/texts/union-top25.md"]),
           ("mended", f"{MN}/mend/facts.json", None, [f"{MN}/texts/mended.md"])]),
    "scene": (
        [(f"notes-{n}", f"{SC}/writers/fw-{n + 6}/facts-mended.json", None,
          [f"{SC}/texts/notes-{n}.md", f"{RUNS}/2026-11-16-known-case/texts/notes-{n}.md"]) for n in (1, 2)]
        + [(f"recipes-{n}", f"{SC}/writers/fw-{n + 8}/facts-mended.json", None,
            [f"{SC}/texts/recipes-{n}.md", f"{RUNS}/2026-11-16-known-case/texts/recipes-{n}.md"]) for n in (1, 2)]),
    "animation": [
        ("one", f"{AN}/notes/an-3/facts.json", None, [f"{AN}/notes/one.md"]),
        ("merged", f"{AN}/notes/merged/facts.json", None, [f"{AN}/notes/merged/merged.md"]),
    ],
}

FIELDS = ("id", "text", "goal", "steps", "without", "about", "probes", "fails_if", "seen_at",
          "by", "run", "on", "mends", "merged_from", "notes")


def words(record):
    """What makes two records the same item: the words a reader is handed."""
    if "goal" in record:
        return ("recipe", record["goal"], record["steps"], tuple(record.get("without", [])))
    return ("note", record["text"])


def short(writer):
    return writer.replace("-", "")


class Area:
    def __init__(self, name):
        self.name = name
        self.items = []          # in the order they were made
        self.by_words = {}       # words -> item
        self.by_id = {}
        self.writer_ids = {}     # "fw-1:n01" or ("an-1", 1) -> item id
        self.lists = {}          # a list's file -> the item ids it holds, in its order

    def add(self, item):
        if item["id"] in self.by_id:
            sys.exit(f"items.py: two items of {self.name} would be {item['id']}")
        self.items.append(item)
        self.by_id[item["id"]] = item
        self.by_words[words(item)] = item
        return item

    def merged_from(self, item, ids):
        item["merged_from"] = sorted(set(item.get("merged_from", [])) | set(ids))

    def probe(self, item, path):
        if not os.path.isfile(os.path.join(ROOT, path)):
            sys.exit(f"items.py: {item['id']}: its test {path} is not there")
        item.setdefault("probes", [])
        if path not in item["probes"]:
            item["probes"].append(path)


def record_fields(record, item):
    for key in ("text", "goal", "steps", "without", "about", "fails_if"):
        if key in record:
            item[key] = record[key]


def animation_ids(lists):
    """A writer's note of the animation is named by its test's file: by the name alone where no other
    note's test has that name, and by the writer and the name where one does. Where one writer's two
    notes share a test, the second also gets a number."""
    seen = {}
    for path, writer, *_ in lists:
        for record in json.load(open(os.path.join(ROOT, path))):
            seen.setdefault(record["probe"].removesuffix(".test.ts"), set()).add(words(record))
    return {stem for stem, kinds in seen.items() if len(kinds) == 1}


def convert_area(name):
    area = Area(name)
    sources = SOURCES[name]
    unique_stems = animation_ids([s for s in sources if s[4] == "writer"]) if name == "animation" else set()
    for path, by, run, on, kind in sources:
        records = json.load(open(os.path.join(ROOT, path)))
        held = []
        base = os.path.dirname(path)
        for place, record in enumerate(records, 1):
            known = area.by_words.get(words(record))
            if kind == "writer":
                if known:
                    sys.exit(f"items.py: {path} note {place} has the words of {known['id']}, which a writer gave before")
                if "id" in record:
                    item_id = f"{short(by)}-{record['id']}"
                else:
                    stem = record["probe"].removesuffix(".test.ts")
                    item_id = stem if stem in unique_stems else f"{short(by)}-{stem}"
                    # One test can stand behind two notes of one writer: the second is numbered.
                    n = 2
                    while (item_id if n == 2 else f"{item_id}-{n - 1}") in area.by_id:
                        n += 1
                    item_id = item_id if n == 2 else f"{item_id}-{n - 1}"
                item = {"id": item_id}
                record_fields(record, item)
                if "from" in record:
                    item["seen_at"] = record["from"]
                item.update(by=by, run=os.path.basename(run), on=on)
                area.add(item)
                if "probe" in record:
                    area.probe(item, f"{base}/probes/{record['probe']}")
                area.writer_ids[f"{by}:{record['id']}" if "id" in record else (by, place)] = item_id
                held.append(item_id)
            elif kind == "mended":
                writer = os.path.basename(base)
                original = area.lists[f"{base}/facts.json"][place - 1]
                if record.get("mended"):
                    if known:
                        sys.exit(f"items.py: {path} note {place} is marked mended, and has the words of {known['id']}")
                    item = {"id": f"{original}-mended"}
                    record_fields(record, item)
                    item.update(by=by, run=os.path.basename(run), on=on, mends=original)
                    area.add(item)
                    # The mender extended the writer's test, so the file tests the mended note.
                    old = area.by_id[original]
                    test = f"{base}/probes/{record['probe']}"
                    if test in old.get("probes", []):
                        old["probes"].remove(test)
                        if not old["probes"]:
                            del old["probes"]
                    area.probe(item, test)
                    held.append(item["id"])
                else:
                    if not known or known["id"] != original:
                        sys.exit(f"items.py: {path} note {place} is not marked mended, and is not {writer}'s note {place}")
                    held.append(original)
            else:
                if kind == "merge":
                    sources_of = [area.writer_ids[f] if isinstance(f, str) else area.writer_ids[(f["writer"], f["n"])]
                                  for f in record["from"]]
                    writers = {s.split(":")[0] if isinstance(s, str) else s["writer"] for s in record["from"]}
                    if record["votes"] != len(writers):
                        sys.exit(f"items.py: {path} note {place}: {record['votes']} votes, from {len(writers)} writers")
                else:
                    sources_of = [area.writer_ids[f] for f in record.get("from", [])]
                if known:
                    item = known
                else:
                    item = {"id": f"{kind}-{place:02d}" if kind != "merge" else f"{'union' if name == 'camera' else 'merged'}-{place:02d}"}
                    record_fields(record, item)
                    item.update(by=by, run=os.path.basename(run), on=on)
                    if kind == "mend" and record.get("was"):
                        was = area.by_words.get(("note", record["was"]))
                        if not was:
                            sys.exit(f"items.py: {path} note {place} mends words that are no item's")
                        item["mends"] = was["id"]
                    area.add(item)
                if sources_of:
                    area.merged_from(item, sources_of)
                if kind == "merge" and "probe" in record:
                    area.probe(item, f"{base}/probes/{record['probe']}")
                if kind == "edit":
                    area.probe(item, f"{base}/probes/{place:02d}.test.ts")
                    said = [f"{key}: {record[key]}" for key in ("edited", "check2", "check3") if key in record]
                    if said:
                        item.setdefault("notes", []).extend(said)
                if kind == "mend" and place in MEND_PROBES:
                    area.probe(item, f"{base}/probes/{MEND_PROBES[place]}.test.ts")
                held.append(item["id"])
        area.lists[path] = held
    texts = []
    for text_name, source, top, files in TEXTS[name]:
        title = open(os.path.join(ROOT, files[0]), encoding="utf-8").readline().removeprefix("# ").rstrip("\n")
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
    if isinstance(value, int):
        return str(value)
    if isinstance(value, list):
        if not value:
            return "[]"
        return "[\n" + "".join(f"    {toml_value(v)},\n" for v in value) + "]"
    raise TypeError(value)


def toml_tables(name, tables, keys, head):
    out = [head]
    for table in tables:
        out.append(f"[[{name}]]")
        for key in keys:
            if key in table:
                out.append(f"{key} = {toml_value(table[key])}")
        extra = set(table) - set(keys)
        if extra:
            raise KeyError(extra)
        out.append("")
    return "\n".join(out)


def written(area, texts):
    items_head = (f"# The items of Babylon Lite's {area.name} code, at {VERSION}: one note or recipe each.\n"
                  "# Made by `bench/items.py convert` from the runs' lists; `design/discs.md` says what each field is.\n")
    texts_head = (f"# The texts handed to subjects about Babylon Lite's {area.name} code, each built from items.\n"
                  "# `bench/items.py check` rebuilds each, and compares it with every file that holds it.\n")
    items = toml_tables("item", area.items, FIELDS, items_head)
    texts_text = toml_tables("text", texts, ("name", "title", "items", "files"), texts_head)
    # What is written must read back as exactly what was meant.
    for text, key, data in ((items, "item", area.items), (texts_text, "text", texts)):
        if tomllib.loads(text)[key] != data:
            sys.exit(f"items.py: the TOML written for {area.name}'s {key}s does not read back the same")
    return items, texts_text


def load(directory, area):
    where = os.path.join(directory, area, VERSION, "items")
    items = tomllib.load(open(os.path.join(where, "items.toml"), "rb"))["item"]
    texts = tomllib.load(open(os.path.join(where, "texts.toml"), "rb"))["text"]
    return {item["id"]: item for item in items}, texts


def build(items, text):
    return notes.render([items[i] for i in text["items"]], text["title"]).encode("utf-8")


def check(directory):
    wrong, count, built = 0, 0, {}
    for area in SOURCES:
        items, texts = load(directory, area)
        for text in texts:
            missing = [i for i in text["items"] if i not in items]
            if missing:
                print(f"WRONG {area}/{text['name']}: no item {', '.join(missing)}")
                wrong += 1
                continue
            made = build(items, text)
            for path in text["files"]:
                count += 1
                built[path] = made
                held = open(os.path.join(ROOT, path), "rb").read()
                if held != made:
                    print(f"WRONG {area}/{text['name']}: built from its items, it is not {path}")
                    wrong += 1
        for item in items.values():
            for path in item.get("probes", []):
                if not os.path.isfile(os.path.join(ROOT, path)):
                    print(f"WRONG {area}/{item['id']}: its test {path} is not there")
                    wrong += 1
    # Every text a run keeps under texts/ is one of these.
    kept = {os.path.relpath(p, ROOT) for p in _glob(os.path.join(ROOT, RUNS, "*", "texts", "*.md"))}
    for path in sorted(kept - set(built)):
        print(f"WRONG {path}: a run handed it over, and no text here is built to it")
        wrong += 1
    # Each run's run.json says which texts it handed over, with their size and SHA-256 sum: each such
    # text must be one of these, and built to that size and sum.
    recorded = 0
    for run_json in sorted(_glob(os.path.join(ROOT, RUNS, "*", "run.json"))):
        handed = json.load(open(run_json)).get("texts")
        for key, said in (handed.items() if isinstance(handed, dict) else []):
            if not (isinstance(said, dict) and str(said.get("file", "")).endswith(".md")):
                continue
            path = os.path.relpath(os.path.normpath(os.path.join(os.path.dirname(run_json), said["file"])), ROOT)
            name = os.path.relpath(run_json, ROOT)
            if path not in built:
                print(f"WRONG {name}: its text {key}, {path}, is built from no items here")
                wrong += 1
                continue
            recorded += 1
            made = built[path]
            if (hashlib.sha256(made).hexdigest(), len(made)) != (said.get("sha256"), said.get("bytes")):
                print(f"WRONG {name}: its text {key} is not, built from items, the size and sum it records")
                wrong += 1
    print(f"{count} files, every one the same, byte for byte, as its text built from items; "
          f"{recorded} texts named in a run.json, every one of the size and SHA-256 sum it gives" if not wrong
          else f"{wrong} WRONG")
    return 1 if wrong else 0


def _glob(pattern):
    import glob
    return glob.glob(pattern)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    one = sub.add_parser("convert")
    one.add_argument("--out", default=DISC)
    two = sub.add_parser("check")
    two.add_argument("dir", nargs="?", default=DISC)
    three = sub.add_parser("text")
    three.add_argument("area")
    three.add_argument("name")
    three.add_argument("dir", nargs="?", default=DISC)
    args = parser.parse_args()
    if args.command == "convert":
        for name in SOURCES:
            area, texts = convert_area(name)
            items_text, texts_text = written(area, texts)
            where = os.path.join(args.out, name, VERSION, "items")
            os.makedirs(where, exist_ok=True)
            for file, text in (("items.toml", items_text), ("texts.toml", texts_text)):
                with open(os.path.join(where, file), "w", encoding="utf-8") as f:
                    f.write(text)
            probed = sum(1 for i in area.items if "probes" in i)
            print(f"{name}: {len(area.items)} items, {probed} with a test; {len(texts)} texts")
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
