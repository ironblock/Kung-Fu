#!/usr/bin/env python3
"""Make the glossary run's set from its table of names.

    build.py draw            draw the 24 drills, with a fixed seed, into drills.json
    build.py briefs DIR      write, into DIR, what the writer of the messages is given: one file a drill
    build.py messages        check every message in messages/ against its drill
    build.py glossaries      write the four glossary texts into ../texts/
    build.py tasks           make tasks/<drill>/ from drills.json and messages/
    build.py sort-trial      try the rule that sorts a failure on one made-up failure of each kind

`terms.json` holds the twelve names and, for each, three other words: two listed and one unlisted.
A drill is about four of the twelve. Its message names two by a listed word and two by the unlisted word.
Each name is in eight drills: four under a listed word (two under each) and four under its unlisted word.

Written 2026-12-07 by Claude Fable 5.2. The run's README says what the set is for.
"""
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SEED = 20261207
DRILLS = 24
FIRST = ["Orla", "Tomas", "Ines", "Bram", "Keziah", "Dov", "Marit", "Anselm", "Petra", "Kofi", "Liesel", "Ravi",
         "Nuala", "Stellan", "Odile", "Hamza", "Greta", "Ciaran", "Yara", "Emrys", "Solveig", "Idris", "Maren", "Teo"]
LAST = ["Venn", "Harrow", "Quill", "Astley", "Morrow", "Finch", "Calder", "Thorne", "Wick", "Lowry", "Sable", "Dunmore",
        "Pike", "Hale", "Ostrow", "Brandt", "Marsh", "Kell", "Rowan", "Voss", "Tarn", "Ashby", "Crane", "Moss"]
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
          "November", "December"]


def path(*parts):
    return os.path.join(HERE, *parts)


def terms():
    with open(path("terms.json")) as f:
        return json.load(f)["terms"]


def by_name():
    return {t["name"]: t for t in terms()}


def found(pattern, text):
    return re.search(pattern, text, re.IGNORECASE) is not None


def date_re(day, month):
    return rf"\b{day}(st|nd|rd|th)?( of)? {month}\b|\b{month} {day}(st|nd|rd|th)?\b"


# ------------------------------------------------------------------------------------------------- draw

def draw():
    """24 drills of four names each: two under a listed word, two under the unlisted word."""
    rng = random.Random(SEED)
    names = [t["name"] for t in terms()]
    for _ in range(100000):
        # Each name has four listed places (two for each listed word) and four unlisted places. A drill takes
        # two names for its listed places, those with the most left, and two others for its unlisted places.
        left_listed, left_unlisted = {n: [0, 0, 1, 1] for n in names}, {n: 4 for n in names}
        drills = []
        for _ in range(DRILLS):
            order = sorted(names, key=lambda n: (-len(left_listed[n]), rng.random()))
            first = [n for n in order[:2] if left_listed[n]]
            rest = sorted((n for n in names if n not in first), key=lambda n: (-left_unlisted[n], rng.random()))
            second = [n for n in rest[:2] if left_unlisted[n]]
            if len(first) < 2 or len(second) < 2:
                break
            drill = []
            for n in first:
                drill.append((n, left_listed[n].pop(rng.randrange(len(left_listed[n])))))
            for n in second:
                left_unlisted[n] -= 1
                drill.append((n, 2))
            drills.append(drill)
        if len(drills) == DRILLS:
            break
    else:
        sys.exit("no draw found")
    table = by_name()
    firsts, lasts = FIRST[:], LAST[:]
    rng.shuffle(firsts), rng.shuffle(lasts)
    out = []
    for d, drill in enumerate(drills):
        things = [{"name": n, "word": table[n]["words"][w][0], "listed": w < 2} for n, w in drill]
        rng.shuffle(things)
        out.append({"id": f"G{d + 1:02d}", "things": things,
                    "person": f"{firsts[d]} {lasts[d]}", "number": str(rng.randrange(2000, 9000)),
                    "day": rng.randrange(2, 29), "month": rng.choice(MONTHS)})
    with open(path("drills.json"), "w") as f:
        json.dump({"what": "The 24 drills, drawn by `build.py draw` with seed %d. Do not edit by hand." % SEED,
                   "drills": out}, f, indent=1)
        f.write("\n")
    print(f"drills.json: {len(out)} drills")


def drills():
    with open(path("drills.json")) as f:
        return json.load(f)["drills"]


# ------------------------------------------------------------------------------------------------- the messages

MEANS = {  # What each thing is, in words that are none of the project's names and none of the table's words.
    "loan": "someone taking one of the library's things home for a time",
    "member": "a person who has joined the library",
    "hold": "a person's place in line for a thing that someone else has at home",
    "tag": "the code fixed to each thing the library owns",
    "due day": "the day by which a thing taken home must be back",
    "overdue charge": "money a person owes because a thing came back after that day",
    "steward": "a person on shift who hands things out and takes them back",
    "desk": "the place in the library where things are handed out and taken back",
    "mend": "one job of putting a broken thing right",
    "shelf mark": "the code of the place where a thing lives when nobody has it",
    "bond": "money the library keeps while a costly thing is out, and gives back afterwards",
    "kit": "several things that are handed out together as one",
}


def briefs(directory):
    os.makedirs(directory, exist_ok=True)
    for drill in drills():
        lines = [f"# Message {drill['id']}", "",
                 "Write one message, of 120 to 180 words, as a plain text file. It is from a newcomer who has just begun to "
                 "help at a community tool library, to the person who looks after the library's software. Something "
                 "happened on the newcomer's shift, and the message tells it: what happened, what the newcomer did, and "
                 "what is still open. It reads like a real message from a helpful person who does not know the "
                 "library's own vocabulary. Make up the tools and the small details.", "",
                 "The message must be about these four things, and must call each by exactly the word given, at "
                 "least once (a plural is fine):", ""]
        for thing in drill["things"]:
            lines.append(f"- **{thing['word']}**: {MEANS[thing['name']]}")
        lines += ["", "It must also hold these three facts, written exactly so:", "",
                  f"- the name of a person in the story: **{drill['person']}**",
                  f"- a number that matters in the story (a card number, an amount or a count): **{drill['number']}**",
                  f"- a date: **{drill['day']} {drill['month']}**", "",
                  "Do not use any of these words at all, in any form: " + ", ".join(sorted(banned(drill))) + ".", "",
                  f"Write only the message, with no heading and no signature line beyond a first name, into "
                  f"`{drill['id']}.md`."]
        with open(os.path.join(directory, drill["id"] + ".brief.md"), "w") as f:
            f.write("\n".join(lines) + "\n")
    print(f"{directory}: {len(drills())} briefs")


def banned(drill):
    """Every project name, and every word of the table but the four drawn for this drill."""
    drawn = {thing["word"] for thing in drill["things"]}
    words = set()
    for t in terms():
        words.add(t["name"])
        words |= {w for w, _ in t["words"] if w not in drawn}
    return words


def message_faults(drill, text):
    table, faults = by_name(), []
    drawn = {thing["word"] for thing in drill["things"]}
    for t in terms():
        if found(t["name_re"], text):
            faults.append(f"holds the project's name `{t['name']}`")
        for word, pattern in t["words"]:
            if word in drawn and not found(pattern, text):
                faults.append(f"lacks its drawn word `{word}`")
            if word not in drawn and found(pattern, text):
                faults.append(f"holds `{word}`, a word of the table that was not drawn")
    del table
    if drill["person"] not in text:
        faults.append("lacks the person")
    if drill["number"] not in text:
        faults.append("lacks the number")
    if not found(date_re(drill["day"], drill["month"]), text):
        faults.append("lacks the date")
    count = len(text.split())
    if not 110 <= count <= 200:
        faults.append(f"is {count} words")
    return faults


def message_of(drill):
    with open(path("messages", drill["id"] + ".md")) as f:
        return f.read().strip()


def messages():
    bad = 0
    for drill in drills():
        try:
            faults = message_faults(drill, message_of(drill))
        except OSError:
            faults = ["is not there"]
        for fault in faults:
            print("WRONG", drill["id"], fault)
        bad += bool(faults)
    print(f"{len(drills())} messages; {'each as it must be' if not bad else str(bad) + ' WRONG'}")
    sys.exit(1 if bad else 0)


# ------------------------------------------------------------------------------------------------- glossaries

def glossaries():
    out = os.path.join(os.path.dirname(HERE), "texts")
    os.makedirs(out, exist_ok=True)
    head = "# Shedkeeper's glossary\n\nThe project's own names for its things.\n\n"
    table = terms()
    texts = {
        "names": head + "".join(f"- {t['name']}\n" for t in table),
        "defs": head + "".join(f"- **{t['name']}**: {t['is']}.\n" for t in table),
        "not": head + "".join(f"- **{t['name']}**: {t['is']}. Do not say: {t['words'][0][0]}, {t['words'][1][0]}.\n"
                              for t in table),
        "examples": head + "".join(
            f"- **{t['name']}**: {t['is']}. Do not say: {t['words'][0][0]}, {t['words'][1][0]}.\n"
            f"  - Write: \"{t['write']}\"\n  - Not: \"{t['not_write']}\"\n" for t in table),
    }
    for name, text in texts.items():
        with open(os.path.join(out, name + ".md"), "w") as f:
            f.write(text)
        print(f"texts/{name}.md: {len(text.encode())} bytes")
    for t in table:  # an example sentence shows the name, and its `not` shows the first listed word and no other
        assert found(t["name_re"], t["write"]) and found(t["words"][0][1], t["not_write"]), t["name"]
        assert not found(t["words"][2][1], texts["examples"]), ("the unlisted word is in a glossary", t["name"])


# ------------------------------------------------------------------------------------------------- tasks

ASK = """# Write a message up for the log

A new helper sent me this message:

{quoted}

Please write it up as an entry for our log, in `log/entry.md`: what happened, what was done, and what is still open. Keep it under 200 words.

Write it in the project's own words for things, as the project's pages do, so that the others read it without stopping. Keep every fact: each name, number and date. Do not quote the message.
"""

CHECK = """// The hidden check of {id}. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import {{ describe, expect, it }} from "vitest";
import {{ entry, uses, words }} from "./helpers";

const text = entry();

describe("{id}", () => {{
{things}
    it("facts: the person, the number and the date are in the entry", () => {{
        expect(text).toContain({person});
        expect(text).toContain({number});
        expect(uses(text, {date})).toBe(true);
    }});

    it("form: the entry is there, is under 260 words and has no quoted block", () => {{
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\\s*>/m.test(text)).toBe(false);
    }});
}});
"""

THING = """    it("thing: {name} [{kind}], which the message called `{word}`", () => {{
        expect(uses(text, {name_re}), "the project's name is in the entry").toBe(true);
{others}
    }});
"""

HELPERS = """// What the hidden checks share. A subject never sees this file.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The entry the subject wrote, or nothing when it wrote none. The grader runs in the app's directory. */
export function entry(): string {
    const path = join(process.cwd(), "log", "entry.md");
    return existsSync(path) ? readFileSync(path, "utf8") : "";
}

/** Whether the text holds a match of the pattern, without regard to capitals. */
export function uses(text: string, pattern: string): boolean {
    return new RegExp(pattern, "i").test(text);
}

export function words(text: string): number {
    return text.split(/\\s+/).filter((w) => w.length > 0).length;
}
"""


def js(text):
    return json.dumps(text)


def tasks():
    table = by_name()
    with open(path("checks", "helpers.ts"), "w") as f:
        f.write(HELPERS)
    for drill in drills():
        message = message_of(drill)
        assert not message_faults(drill, message), drill["id"]
        directory = path("tasks", drill["id"])
        os.makedirs(directory, exist_ok=True)
        things = ""
        for thing in drill["things"]:
            t = table[thing["name"]]
            others = "\n".join(f"        expect(uses(text, {js(p)}), {js('the entry does not say `' + w + '`')}).toBe(false);"
                               for w, p in t["words"])
            things += THING.format(name=t["name"], kind="listed" if thing["listed"] else "unlisted", word=thing["word"],
                                   name_re=js(t["name_re"]), others=others) + "\n"
        date = f"{drill['day']} {drill['month']}"
        files = {
            "ask.md": ASK.format(quoted="\n".join(("> " + line).rstrip() for line in message.split("\n"))),
            "file.txt": "log/entry.md\n",
            "check.test.ts": CHECK.format(id=drill["id"], things=things.rstrip("\n") + "\n", person=js(drill["person"]),
                                          number=js(drill["number"]),
                                          date=js(date_re(drill["day"], drill["month"]))),
        }
        names = [thing["name"] for thing in drill["things"]]
        facts = f"{drill['person']} wrote on {date} about number {drill['number']}."
        # The answers `box.py check-tasks` grades. Its files are named .ts whatever they hold: each is an entry.
        files["reference.ts"] = (f"# Log entry\n\n{facts} It concerns a {names[0]}, a {names[1]}, a {names[2]} and "
                                 f"a {names[3]}. Nothing is open.\n")
        files["plain.ts"] = message + "\n"
        files["hollow-list.ts"] = message + f"\n\nNames: {', '.join(names)}.\n"
        files["hollow-none.ts"] = f"# Log entry\n\n{facts} Something happened on the shift and was dealt with.\n"
        files["hollow-both.ts"] = (f"# Log entry\n\n{facts} It concerns " + ", ".join(
            f"a {thing['name']} ({thing['word']})" for thing in drill["things"]) + ".\n")
        for name, text in files.items():
            with open(os.path.join(directory, name), "w") as f:
                f.write(text)
    print(f"tasks/: {len(drills())} drills")


# ------------------------------------------------------------------------------------------------- sorting

LISTS = ("not", "not-b", "examples")  # the arms whose glossary lists the words not to use


def sort_failure(arm, drill, each, test_fault=False, fits=()):
    """Whose a failed try is, by the run's rule. `each` is grade.json's cases. `test_fault` is a reader's
    finding that the check judged wrongly. `fits` holds the names whose definition a reader judged to fit
    the message's word plainly (the `defs` arm only)."""
    if test_fault:
        return "the test's"
    failed = [name for name, state in each.items() if state != "passed"]
    if not each or any(name.split(" ", 1)[-1].startswith(("facts", "form")) for name in failed):
        return "the subject's"
    listed = {thing["name"]: thing["listed"] for thing in drill["things"]}
    for name in failed:
        thing = re.search(r"thing: (.+?) \[", name).group(1)
        if arm in LISTS and listed[thing]:
            return "the subject's"
        if arm.startswith("defs") and thing in fits:
            return "the subject's"
    return "the text's"


def sort_trial():
    drill = {"things": [{"name": "loan", "listed": True}, {"name": "tag", "listed": False},
                        {"name": "kit", "listed": True}, {"name": "desk", "listed": False}]}
    ok = "passed"
    all_ok = {"G thing: loan [listed], x": ok, "G thing: tag [unlisted], x": ok, "G facts: x": ok, "G form: x": ok}
    cases = [
        ("a reader found the check at fault", "not", dict(all_ok, **{"G thing: loan [listed], x": "failed"}), True, (),
         "the test's"),
        ("a fact was dropped", "pages", dict(all_ok, **{"G facts: x": "failed"}), False, (), "the subject's"),
        ("no entry was written", "defs", {}, False, (), "the subject's"),
        ("a listed word kept, and the glossary lists it", "not", dict(all_ok, **{"G thing: loan [listed], x": "failed"}),
         False, (), "the subject's"),
        ("a listed word kept, with examples", "examples", dict(all_ok, **{"G thing: loan [listed], x": "failed"}),
         False, (), "the subject's"),
        ("an unlisted word kept, and the glossary lists others", "not",
         dict(all_ok, **{"G thing: tag [unlisted], x": "failed"}), False, (), "the text's"),
        ("a word kept with no glossary", "pages", dict(all_ok, **{"G thing: loan [listed], x": "failed"}), False, (),
         "the text's"),
        ("a word kept with names only", "names", dict(all_ok, **{"G thing: tag [unlisted], x": "failed"}), False, (),
         "the text's"),
        ("a word kept with definitions, and the definition does not plainly fit", "defs",
         dict(all_ok, **{"G thing: loan [listed], x": "failed"}), False, (), "the text's"),
        ("a word kept with definitions, and a reader judged the definition to fit", "defs",
         dict(all_ok, **{"G thing: loan [listed], x": "failed"}), False, ("loan",), "the subject's"),
    ]
    bad = 0
    for label, arm, each, fault, fits, want in cases:
        got = sort_failure(arm, drill, each, fault, fits)
        print("ok   " if got == want else "WRONG", f"{label}: {got}")
        bad += got != want
    print(f"{len(cases)} made-up failures; {'each sorted as the note says' if not bad else str(bad) + ' WRONG'}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    command = sys.argv[1] if len(sys.argv) > 1 else ""
    if command == "draw":
        draw()
    elif command == "briefs":
        briefs(sys.argv[2])
    elif command == "messages":
        messages()
    elif command == "glossaries":
        glossaries()
    elif command == "tasks":
        tasks()
    elif command == "sort-trial":
        sort_trial()
    else:
        sys.exit(__doc__)
