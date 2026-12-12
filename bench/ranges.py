#!/usr/bin/env python3
"""Each technique's range: the releases of Babylon Lite at which its probe holds.

    ranges.py export --clone DIR --out LIB [--release V ...]
    ranges.py run AREA --lib LIB --runner RUNNER --out FILE [--release V ...] [--no-shim] [--again]
    ranges.py table RUNFILE ... [--again RUNFILE ...]
    ranges.py check
    ranges.py selfcheck

A technique is one note about the library, in `discs/babylon-lite/<area>/1.39/items/items.toml`. Some techniques
name probes: vitest files, kept under `runs/`, that run the library and assert what the technique says. A
release is one `[[release]]` of `discs/babylon-lite/versions.toml`. That file gives the order of the
releases, and this tool takes the order from it and from nowhere else. A release with `left_out` is not
in the order, and is never run. `bench/README.md` says how to run the whole thing from nothing.

`export` writes the library as it was at each release: `packages/babylon-lite/src`, `shaders` and
`package.json` of the release's commit, into LIB/<commit>. DIR is a clone of
https://github.com/BabylonJS/babylon-lite; a clone made with `--filter=blob:none --no-checkout` is
enough. It does not use `git archive`. A trial of 2026-12-06, before this tool, used it in such a
clone for 1.39.0, and reported that git fetched 4,342 files, 125 MB; the three paths hold 1,363 files,
8 MB. `export` lists the files of the three paths, fetches in one batch those the clone does not hold,
and writes each. A commit already in LIB is left as it is.

`run` runs the probes of one area's techniques at each release, or at each release named, in the order of
versions.toml. It needs node on PATH. A commit is run once: releases that share a commit get the same
outcome, and naming one of them runs and records them all. For each directory of probes it makes a
layout in a temporary directory outside the repository, as the probes' writers had it:

    app/checks/         the probes the techniques name, and beside them the directory's other .ts files,
                        `scene-helpers.ts` from one level above where it is there, and `helpers.ts`
                        from the area's drills where the directory has none
    babylon-lite        a link to LIB/<commit>, for probes that reach the library by a relative path
    node_modules        a link to RUNNER/node_modules

It runs vitest once in each layout, with the config `bench/notes.py check` writes: `@babylonjs/lite` is
`src/index.ts`, and nothing is built. Each probe file then has one of three outcomes: `holds`, `differs`
or `could not run`. The rule is that of `bench/notes.py`, which calls an outcome a state:
`ranges.py run --help` gives it, and this tool asks that function. A technique with several probe files
holds when every one holds; else it differs when any differs; else it could not run.

A probe file is run once where two paths hold the same bytes, and every helper file that either names
by a relative import is the same in both layouts: the animation merge's probes are such copies.
`bench/webgpu-flags.mjs` is loaded into node first, unless `--no-shim`: without the constants it
defines, every animation probe could not run at 1.3.0 to 1.7.0. Where vitest gives no report in a
layout, each of its probes could not run, and `run` prints a line that starts with NOTE.

FILE is the results file. It is written again after each commit, so a run that was stopped goes on
with the same command: a release already in FILE is not run again, unless `--again`. It holds:

    area       the area
    commands   each command that added to the file: its words, the date, whether the shim was
               loaded, and the releases it ran that no later command ran again. LIB and RUNNER stand
               for this machine's paths, and FILE for a results file outside the repository
    runner     the version of node, and of each package the area's `runner-package.json` names, as
               installed in RUNNER. A run does not go on with another runner
    probes     how many probe files the techniques name, and how many were run, each once
    releases   each release that was run with its commit, in the order of versions.toml
    items      one line for each technique with a probe: its stretches. A stretch is [first, last, outcome]:
               the technique had that outcome at every release of `releases` from first to last. Where the
               outcome is not "holds", three more follow: the probe file, the name of the first
               failing test, and the first line of the failure, as `notes.py` chooses them. The
               stretch ends where any of the three changes. A line longer than 300 characters is cut

No path of this machine is written into FILE: a path is cut to `<probes>/...`, `<library>/...` or its
last part, and the tool stops rather than write `/tmp/` or `/home/`.

`table` makes each area's `discs/babylon-lite/<area>/1.39/items/ranges.toml` from a results file in
the repository. The file names its results file in `results` and its day in `made`, and has one
`[[range]]` for each technique with a probe:

    id         the technique
    earliest, latest   the first and last release, in the order, at which the technique holds
    before     the outcome at the release just before `earliest`: "differs", "could not run", "not run",
               or "nothing earlier" when `earliest` is the first release of the order
    after      the same for the release just after `latest`, or "nothing later"
    checked    how many releases the technique was run at
    holes      each stretch between `earliest` and `latest` where the technique does not hold, as
               [first, last, outcome]. A stretch that was not run is listed, as "not run". The key is
               left out when there is none
    holds      "nowhere", in place of `earliest`, `latest`, `before` and `after`, when it holds at no release
    unsteady   the releases at which a second sweep gave the technique another outcome than the first. The key
               is left out when there is none, and when there was no second sweep

`table --again` takes the results file of a second sweep of an area: the same probes at the same releases,
run again. The table then names it in `again`. Every key above is still made from the first results file
alone. The second is there to mark what did not come out the same twice, and is not there to choose the
better of two outcomes. Two sweeps that agree do not show that an outcome is steady.
`table` and `check` refuse a second sweep that is not of the same releases, techniques and probes, with the
same runner and shim, or that is the first file itself. An end whose release is in `unsteady` is not seen.

An end of a range is seen only where `before` or `after` is "differs". With any other word it is as far
as anyone has looked. `design/discs.md`, under "Ranges", says what a range is.

`check` needs no library and no runner. It reads versions.toml. Then, for each area: ranges.toml is,
byte for byte, what `table` makes from the results file it names, and from the second it names in `again`; every technique that names a probe has a
range and no other id has one; every release a range names is in the order; the results file's releases
are in the order of versions.toml with the commits it gives, and releases of one commit have one
outcome. While no area has a ranges.toml it says so and passes. Once one area has one, every area with
probes must. It exits with 1 when anything is wrong, and names each thing.

`selfcheck` tries the rules on made-up outcomes, with no library: how a range follows from outcomes,
how a technique's outcome follows from its probes', which copies of a probe are run once, how the results
file is written and read, and whether `check` catches a fault of each kind in a made-up tree.

`table` and `check` take `--root DIR`, a tree to use in place of the repository, for a trial.

What a range does not say: a probe can test more than its technique, or less, so a range is the range of the
probe. "could not run" often means the library changed, as when a name is not yet exported. "differs"
can mean the probe could not run: `expect(() => f()).not.toThrow()` fails on an assertion when `f` is
missing. Commits between two releases are not run.

Written 2026-12-06 by Claude Fable 5.2, for issue #8.
"""
import argparse
import datetime
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import tomllib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import notes  # noqa: E402

DISC = "discs/babylon-lite"
VERSION = "1.39"
VERSIONS = f"{DISC}/versions.toml"
SHIM = os.path.join(HERE, "webgpu-flags.mjs")
PACKAGE = "packages/babylon-lite"
PATHS = (f"{PACKAGE}/src", f"{PACKAGE}/shaders", f"{PACKAGE}/package.json")
ABOVE = ("scene-helpers.ts",)       # a helper file the scene writers kept one level above their probes
HOLDS, DIFFERS, NOT_RUN_ABLE = "holds", "differs", "could not run"
STATES = (HOLDS, DIFFERS, NOT_RUN_ABLE)
NOT_RUN, NOWHERE, NOTHING_EARLIER, NOTHING_LATER = "not run", "nowhere", "nothing earlier", "nothing later"
LONGEST = 300                       # a failure line is cut here
PRIVATE = ("/tmp/", "/home/")       # no results file may hold these
WHAT = ("Each item's outcome at each release it was run at. Written by `bench/ranges.py run`; "
        "the top of that file says what each key is.")


def say(*words):
    print(*words, flush=True)


def as_json(value):
    """A value as one line of JSON, which is also how TOML writes a string, a number or a list of them."""
    return json.dumps(value, ensure_ascii=False)


def items_path(area):
    return f"{DISC}/{area}/{VERSION}/items/items.toml"


def ranges_path(area):
    return f"{DISC}/{area}/{VERSION}/items/ranges.toml"


# ---- the releases, and the items

def read_versions(root):
    """The releases of versions.toml: (those in the order, those left out, what is wrong with the file)."""
    try:
        with open(os.path.join(root, VERSIONS), "rb") as handle:
            whole = tomllib.load(handle)
    except (OSError, tomllib.TOMLDecodeError) as err:
        return [], [], [f"{VERSIONS}: cannot be read: {err}"]
    wrong, order, left, seen = [], [], [], set()
    for key in sorted(set(whole) - {"release"}):
        wrong.append(f"{VERSIONS}: `{key}` is not a key it has; it is a list of `[[release]]` tables")
    for n, release in enumerate(whole.get("release", []), 1):
        at = f"{VERSIONS}, release {n}"
        for key in sorted(set(release) - {"version", "date", "commit", "left_out"}):
            wrong.append(f"{at}: `{key}` is not a key a release has")
        version, commit = release.get("version"), release.get("commit")
        if not isinstance(version, str) or not version:
            wrong.append(f"{at}: it has no `version`")
            continue
        if version in seen:
            wrong.append(f"{at}: {version} is there twice")
        seen.add(version)
        if not isinstance(release.get("date"), datetime.datetime):
            wrong.append(f"{at}: `date` should be a date and time, as npm gives it")
        if not isinstance(commit, str) or not re.fullmatch(r"[0-9a-f]{40}", commit):
            wrong.append(f"{at}: `commit` should be a commit's full id")
        if "left_out" in release and not (isinstance(release["left_out"], str) and release["left_out"].strip()):
            wrong.append(f"{at}: `left_out` should say why")
        (left if "left_out" in release else order).append(release)
    if not order:
        wrong.append(f"{VERSIONS}: it holds no release in the order")
    return order, left, wrong


def areas(root):
    return sorted(os.path.basename(os.path.dirname(os.path.dirname(os.path.dirname(path))))
                  for path in glob.glob(os.path.join(root, DISC, "*", VERSION, "items", "items.toml")))


def probed(root, area):
    """Each technique of the area that names a probe, in the file's order: {id: its probes' paths}."""
    with open(os.path.join(root, items_path(area)), "rb") as handle:
        return {item["id"]: list(item["probes"]) for item in tomllib.load(handle)["item"] if item.get("probes")}


# ---- export

def git(clone, *words, **more):
    return subprocess.run(["git", "-C", clone, *words], check=True, capture_output=True, **more)


def held_objects(clone):
    """Every object the clone holds now. Nothing is fetched to learn it."""
    env = dict(os.environ, GIT_NO_LAZY_FETCH="1")
    return set(git(clone, "cat-file", "--batch-check=%(objectname)", "--batch-all-objects", "--unordered",
                   env=env, text=True).stdout.split())


def export_commit(clone, commit, dest, held):
    """Write the commit's files under PATHS into dest. (files, bytes, blobs fetched)"""
    rows = []
    for line in git(clone, "ls-tree", "-r", "-z", commit, "--", *PATHS).stdout.decode().split("\0"):
        if line:
            meta, path = line.split("\t", 1)
            mode, kind, oid = meta.split()
            if kind == "blob":
                rows.append((mode, oid, path))
    if not any(path.startswith(PATHS[0] + "/") for _, _, path in rows):
        sys.exit(f"ranges.py: commit {commit} has no {PATHS[0]}")
    missing = sorted({oid for _, oid, _ in rows} - held)
    if missing:
        # One fetch for all of them. Asked for one by one, each would be a request of its own.
        subprocess.run(["git", "-C", clone, "-c", "fetch.negotiationAlgorithm=noop", "fetch", "--quiet", "origin",
                        "--no-tags", "--no-write-fetch-head", "--recurse-submodules=no", "--filter=blob:none", "--stdin"],
                       input="\n".join(missing) + "\n", text=True, check=True)
        held.update(missing)
    reader = subprocess.Popen(["git", "-C", clone, "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              env=dict(os.environ, GIT_NO_LAZY_FETCH="1"))
    size = 0
    for mode, oid, path in rows:
        reader.stdin.write((oid + "\n").encode())
        reader.stdin.flush()
        head = reader.stdout.readline().split()
        if len(head) != 3 or head[1] != b"blob":
            sys.exit(f"ranges.py: the clone does not give {path} of {commit}: {b' '.join(head).decode()}")
        data = reader.stdout.read(int(head[2]))
        reader.stdout.read(1)
        there = os.path.join(dest, path)
        os.makedirs(os.path.dirname(there), exist_ok=True)
        if mode == "120000":
            os.symlink(data.decode(), there)
        else:
            with open(there, "wb") as handle:
                handle.write(data)
        size += len(data)
    reader.stdin.close()
    reader.wait()
    return len(rows), size, len(missing)


def chosen_releases(order, left, named):
    """The releases to work on, in the order: all of them, or those named."""
    if not named:
        return list(order)
    known = {r["version"] for r in order}
    for version in named:
        out = next((r for r in left if r["version"] == version), None)
        if out:
            sys.exit(f"ranges.py: {version} is left out of the order in {VERSIONS}: {out['left_out']}")
        if version not in known:
            sys.exit(f"ranges.py: {VERSIONS} has no release {version}")
    return [r for r in order if r["version"] in named]


def by_commit(releases):
    """{commit: its releases' versions}, both in the order given."""
    found = {}
    for release in releases:
        found.setdefault(release["commit"], []).append(release["version"])
    return found


def export(args):
    order, left, wrong = read_versions(ROOT)
    if wrong:
        sys.exit("ranges.py: " + "\nranges.py: ".join(wrong))
    clone, lib = os.path.abspath(args.clone), os.path.abspath(args.out)
    inside = subprocess.run(["git", "-C", clone, "rev-parse", "--absolute-git-dir"], capture_output=True, text=True)
    if inside.returncode or not os.path.realpath(inside.stdout.strip()).startswith(os.path.realpath(clone)):
        sys.exit(f"ranges.py: {clone} is not a clone. Make one with: git clone --filter=blob:none --no-checkout "
                 f"https://github.com/BabylonJS/babylon-lite {clone}")
    held, made = None, 0
    for commit, versions in by_commit(chosen_releases(order, left, args.release)).items():
        dest, names = os.path.join(lib, commit), " and ".join(versions)
        if os.path.isdir(dest):
            say(f"{names}: {commit[:10]} is already there")
            continue
        if subprocess.run(["git", "-C", clone, "cat-file", "-e", commit + "^{commit}"], capture_output=True,
                          env=dict(os.environ, GIT_NO_LAZY_FETCH="1")).returncode:
            sys.exit(f"ranges.py: the clone does not hold commit {commit}, of {names}. "
                     f"Fetch it with: git -C {clone} fetch --filter=blob:none origin {commit}")
        if held is None:
            held = held_objects(clone)
        part = dest + ".part"
        shutil.rmtree(part, ignore_errors=True)
        files, size, fetched = export_commit(clone, commit, part, held)
        os.rename(part, dest)
        made += 1
        say(f"{names}: {commit[:10]}: {files} files, {size / 1e6:.1f} MB, {fetched} of them fetched")
    say(f"{made} commits written to {lib}")


# ---- run: the layouts

SPECIFIER = re.compile(r"""["']((?:\.{1,2}/|#)[^"'\n]*)["']""")


def reached(text, beside):
    """The files of `beside` ({name: bytes}) that a text may name by a relative import, and those they name.

    It reads every quoted word that starts with `./`, `../` or `#` as an import. So it can take a file
    that is not imported, and it cannot miss one that is imported in the usual way."""
    found, todo = set(), [text]
    while todo:
        for specifier in SPECIFIER.findall(todo.pop()):
            name = re.sub(r"\.(ts|js|mts|mjs)$", "", specifier.rsplit("/", 1)[-1].lstrip("#")) + ".ts"
            if name in beside and name not in found:
                found.add(name)
                todo.append(beside[name].decode("utf-8", "replace"))
    return found


def plan_layouts(root, area, probes_of):
    """One layout for each directory of probes, and which run stands for each probe file.

    (layouts, stands): a layout is (the directory, the probe files to run there, {name: path} of the files
    to put beside them); `stands` gives, for each probe path, the path whose run gives its outcome."""
    drills = os.path.join(root, DISC, area, VERSION, "drills", area, "checks", "helpers.ts")
    named = {}
    for paths in probes_of.values():
        for path in paths:
            named.setdefault(os.path.dirname(path), set()).add(os.path.basename(path))
    layouts, stands, first = [], {}, {}
    for directory in sorted(named):
        there = os.path.join(root, directory)
        beside = {name: os.path.join(there, name) for name in sorted(os.listdir(there))
                  if name.endswith(".ts") and not name.endswith(".test.ts") and not name.startswith("vitest.config")}
        for name in ABOVE:
            above = os.path.join(os.path.dirname(there), name)
            if name not in beside and os.path.isfile(above):
                beside[name] = above
        if "helpers.ts" not in beside and os.path.isfile(drills):
            beside["helpers.ts"] = drills
        held = {name: open(path, "rb").read() for name, path in beside.items()}
        here = []
        for name in sorted(named[directory]):
            path = f"{directory}/{name}"
            if not os.path.isfile(os.path.join(root, path)):
                sys.exit(f"ranges.py: the probe {path} is not there")
            data = open(os.path.join(root, path), "rb").read()
            context = hashlib.sha256(data)
            for helper in sorted(reached(data.decode("utf-8", "replace"), held)):
                context.update(b"\0" + helper.encode() + b"\0" + hashlib.sha256(held[helper]).digest())
            stands[path] = first.setdefault(context.hexdigest(), path)
            if stands[path] == path:
                here.append(name)
        if here:
            layouts.append((directory, here, beside))
    return layouts, stands


def cut(strip, text):
    text = strip(text)
    return text if len(text) <= LONGEST else text[:LONGEST].rstrip() + " …"


def run_layout(root, layout, library, runner, node, shim, timeout, work, keep):
    """Run one directory's probes against one copy of the library. {probe path: (state, test, line)}"""
    directory, names, beside = layout
    box = tempfile.mkdtemp(prefix="layout-", dir=work)
    checks = os.path.join(box, "app", "checks")
    os.makedirs(checks)
    for name in names:
        shutil.copy(os.path.join(root, directory, name), os.path.join(checks, name))
    for name, path in beside.items():
        shutil.copy(path, os.path.join(checks, name))
    os.symlink(library, os.path.join(box, "babylon-lite"))
    os.symlink(os.path.join(runner, "node_modules"), os.path.join(box, "node_modules"))
    config = os.path.join(box, "vitest.config.mjs")
    helpers = os.path.join(checks, "helpers.ts")
    with open(config, "w", encoding="utf-8") as handle:
        # The cache is in the layout, and goes with it: vitest would else fill the runner's node_modules.
        handle.write(notes._config(checks, library, helpers if os.path.isfile(helpers) else None, os.path.join(box, "cache")))
    env = dict(os.environ)
    if shim:
        shutil.copy(shim, os.path.join(box, "webgpu-flags.mjs"))
        env["NODE_OPTIONS"] = (env.get("NODE_OPTIONS", "") + " --import " + json.dumps(os.path.join(box, "webgpu-flags.mjs"))).strip()
    strip = notes.Stripper([(checks, "<probes>"), (os.path.join(library, *PACKAGE.split("/")), "<library>"),
                            (library, "<library>"), (box, "<work>"), (work, "<work>"), (runner, "<runner>")])
    out, report, problem = os.path.join(box, "report.json"), {}, None
    try:
        ran = subprocess.run([node, os.path.join(runner, "node_modules", "vitest", "vitest.mjs"), "run", "--config", config,
                              "--reporter=json", f"--outputFile={out}"], cwd=box, capture_output=True, text=True,
                             timeout=timeout, env=env)
        if os.path.isfile(out):
            with open(out, encoding="utf-8") as handle:
                report = json.load(handle)
        else:
            problem = "vitest wrote no report: " + notes._first_line(ran.stderr[-2000:] or ran.stdout[-2000:])
    except subprocess.TimeoutExpired:
        problem = f"vitest did not finish in {timeout} s"
    if problem:
        # Every probe of the layout is then "could not run", by the rule of notes.py. Say so now, since the cause is not the library.
        say(f"NOTE {directory}: {strip(problem)}")
    entries = {os.path.relpath(os.path.realpath(e["name"]), os.path.realpath(checks)): e for e in report.get("testResults", [])}
    found = {}
    for name in names:
        state, test, line = (NOT_RUN_ABLE, "", problem) if problem else notes._judge_file(entries.get(name))
        found[f"{directory}/{name}"] = (state, cut(strip, test), cut(strip, line))
    if keep:
        say(f"kept: {box}")
    else:
        shutil.rmtree(box, ignore_errors=True)
    return found


# ---- an item's outcome, and its range

def combine(states):
    """A technique's outcome from its probe files': holds when every one holds; else differs when any differs."""
    if all(state == HOLDS for state in states):
        return HOLDS
    return DIFFERS if DIFFERS in states else NOT_RUN_ABLE


def item_outcome(paths, files):
    """[state] when the technique holds; else [state, probe, test, line] of its first probe that has the technique's state."""
    state = combine([files[path][0] for path in paths])
    if state == HOLDS:
        return [HOLDS]
    path = next(p for p in paths if files[p][0] == state)
    return [state, path, files[path][1], files[path][2]]


def stretches(order, value):
    """Cut `order` where `value(release)` changes: [(first, last, value)]."""
    found = []
    for release in order:
        this = value(release)
        if found and found[-1][2] == this:
            found[-1][1] = release
        else:
            found.append([release, release, this])
    return [tuple(s) for s in found]


def derive(order, states):
    """A technique's range. `order` is the releases' versions, in the order; `states` is {version: outcome} where it was run."""
    held = [n for n, version in enumerate(order) if states.get(version) == HOLDS]
    checked = sum(1 for version in order if version in states)
    if not held:
        return {"holds": NOWHERE, "checked": checked}
    first, last = held[0], held[-1]
    found = {
        "earliest": order[first], "latest": order[last],
        "before": NOTHING_EARLIER if first == 0 else states.get(order[first - 1], NOT_RUN),
        "after": NOTHING_LATER if last == len(order) - 1 else states.get(order[last + 1], NOT_RUN),
        "checked": checked,
    }
    holes = [list(s) for s in stretches(order[first:last + 1], lambda v: states.get(v, NOT_RUN)) if s[2] != HOLDS]
    if holes:
        found["holes"] = holes
    return found


# ---- the results file

def results_text(data):
    """The results file's text: one line for each command, each release and each technique."""
    order = [version for version, _ in data["releases"]]
    out = ["{", f' "what": {as_json(WHAT)},', f' "area": {as_json(data["area"])},', ' "commands": [']
    out.append(",\n".join("  " + as_json(command) for command in data["commands"]))
    out += [" ],", f' "runner": {as_json(data["runner"])},', f' "probes": {as_json(data["probes"])},', ' "releases": [']
    out.append(",\n".join("  " + as_json(pair) for pair in data["releases"]))
    out += [" ],", ' "items": {']
    rows = []
    for item, at in data["items"].items():
        cut_up = [[first, last] + outcome for first, last, outcome in stretches(order, at.__getitem__)]
        rows.append(f"  {as_json(item)}: {as_json(cut_up)}")
    out += [",\n".join(rows), " }", "}"]
    text = "\n".join(out) + "\n"
    for word in PRIVATE:
        if word in text:
            where = next(row for row in text.splitlines() if word in row)
            sys.exit(f"ranges.py: the results would hold a path of this machine, and were not written: {where[:200]}")
    return text


def read_results(text):
    """(data, what is wrong with it). Each technique's stretches are opened out: {item: {version: [state, ...]}}."""
    try:
        data = json.loads(text)
    except ValueError as err:
        return None, [f"it is not JSON: {err}"]
    wrong = []
    for key, kind in (("area", str), ("commands", list), ("runner", dict), ("probes", dict), ("releases", list), ("items", dict)):
        if not isinstance(data.get(key), kind):
            wrong.append(f"it has no `{key}`, or one of another kind")
    if wrong:
        return None, wrong
    for word in PRIVATE:
        if word in text:
            wrong.append(f"it holds `{word}`, a path of some machine")
    if not all(isinstance(p, list) and len(p) == 2 and all(isinstance(w, str) for w in p) for p in data["releases"]):
        return None, wrong + ["each of its `releases` should be a release and its commit"]
    order = [version for version, _ in data["releases"]]
    if len(set(order)) != len(order):
        return None, wrong + ["a release is in its `releases` twice"]
    place = {version: n for n, version in enumerate(order)}
    ran = [v for command in data["commands"] for v in (command.get("releases", []) if isinstance(command, dict) else [])]
    if sorted(ran) != sorted(order):
        wrong.append("its commands' releases are not its `releases`, each once")
    opened = {}
    for item, cut_up in data["items"].items():
        at = {}
        for stretch in cut_up if isinstance(cut_up, list) else [None]:
            if not (isinstance(stretch, list) and len(stretch) in (3, 6) and all(isinstance(w, str) for w in stretch)
                    and stretch[0] in place and stretch[1] in place and place[stretch[0]] <= place[stretch[1]]
                    and stretch[2] in STATES and (len(stretch) == 3) == (stretch[2] == HOLDS)):
                wrong.append(f"{item}: {json.dumps(stretch)[:120]} is not a stretch")
                continue
            for version in order[place[stretch[0]]:place[stretch[1]] + 1]:
                if version in at:
                    wrong.append(f"{item}: it has two outcomes at {version}")
                at[version] = stretch[2:]
        for version in order:
            if version not in at:
                wrong.append(f"{item}: it has no outcome at {version}")
        opened[item] = at
    if wrong:
        return None, wrong
    data["items"] = opened
    return data, []


def against(data, order, probes_of):
    """What is wrong with opened results, held to versions.toml's order and to the techniques that name probes."""
    wrong, commit_of = [], {r["version"]: r["commit"] for r in order}
    place = {r["version"]: n for n, r in enumerate(order)}
    ran = [version for version, _ in data["releases"]]
    for version, commit in data["releases"]:
        if version not in commit_of:
            wrong.append(f"its release {version} is not in the order of {VERSIONS}")
        elif commit != commit_of[version]:
            wrong.append(f"its release {version} is of commit {commit}, and {VERSIONS} gives {commit_of[version]}")
    if not wrong and [place[v] for v in ran] != sorted(place[v] for v in ran):
        wrong.append(f"its releases are not in the order of {VERSIONS}")
    for item in probes_of:
        if item not in data["items"]:
            wrong.append(f"{item} names a probe, and is not in it")
    for item in data["items"]:
        if item not in probes_of:
            wrong.append(f"{item} is in it, and is not an item that names a probe")
    for versions in by_commit([{"version": v, "commit": c} for v, c in data["releases"]]).values():
        for item, at in data["items"].items():
            if any(at[v] != at[versions[0]] for v in versions):
                wrong.append(f"{item}: {' and '.join(versions)} are one commit, and it has two outcomes there")
    return wrong


def runner_versions(root, area, runner, node):
    """The version of node, and of each package the area's runner-package.json names, as installed."""
    package = os.path.join(root, DISC, area, VERSION, "drills", area, "checks", "runner-package.json")
    with open(package, encoding="utf-8") as handle:
        names = sorted(json.load(handle)["dependencies"])
    found = {"node": subprocess.run([node, "--version"], capture_output=True, text=True, check=True).stdout.strip().lstrip("v")}
    for name in names:
        installed = os.path.join(runner, "node_modules", *name.split("/"), "package.json")
        if not os.path.isfile(installed):
            sys.exit(f"ranges.py: the runner has no node_modules/{name}. Install it from {os.path.relpath(package, root)}")
        with open(installed, encoding="utf-8") as handle:
            found[name] = json.load(handle)["version"]
    return found


def run(args):
    area = args.area
    order, left, wrong = read_versions(ROOT)
    if wrong:
        sys.exit("ranges.py: " + "\nranges.py: ".join(wrong))
    if area not in areas(ROOT):
        sys.exit(f"ranges.py: {DISC} has no area {area}")
    probes_of = probed(ROOT, area)
    if not probes_of:
        sys.exit(f"ranges.py: no item of {area} names a probe")
    lib, runner, out = os.path.abspath(args.lib), os.path.abspath(args.runner), os.path.abspath(args.out)
    node = shutil.which("node")
    if not node:
        sys.exit("ranges.py: node is not on PATH")
    if not os.path.isfile(os.path.join(runner, "node_modules", "vitest", "vitest.mjs")):
        sys.exit(f"ranges.py: {runner} has no node_modules/vitest")
    installed = runner_versions(ROOT, area, runner, node)
    layouts, stands = plan_layouts(ROOT, area, probes_of)
    counted = {"named": len(stands), "run": sum(len(names) for _, names, _ in layouts)}
    data = {"area": area, "commands": [], "runner": installed, "probes": counted, "releases": [], "items": {i: {} for i in probes_of}}
    if os.path.isfile(out):
        with open(out, encoding="utf-8") as handle:
            data, wrong = read_results(handle.read())
        if not wrong and data["area"] != area:
            wrong = [f"it is of {data['area']}"]
        wrong = wrong or against(data, order, probes_of)
        if not wrong:
            wrong = [f"its {key} is not this run's" for key, mine in (("area", area), ("runner", installed), ("probes", counted))
                     if data[key] != mine]
        if wrong:
            sys.exit(f"ranges.py: {out} cannot be gone on with: " + "; ".join(wrong[:5]))
    have = {version for version, _ in data["releases"]}
    asked = {r["version"] for r in chosen_releases(order, left, args.release)}
    # A commit is run when a release of it was asked for, and all its releases get the outcome.
    todo = {commit: versions for commit, versions in by_commit(order).items()
            if set(versions) & asked and (args.again or not set(versions) <= have)}
    absent = [commit for commit in todo if not os.path.isdir(os.path.join(lib, commit, *PATHS[0].split("/")))]
    if absent:
        sys.exit(f"ranges.py: {lib} does not hold {len(absent)} of the commits to run; export them first: " + " ".join(absent))
    words = ["python3", "bench/ranges.py", "run", area, "--lib", "LIB", "--runner", "RUNNER", "--out",
             os.path.relpath(out, ROOT) if out.startswith(ROOT + os.sep) else "FILE"]
    words += (["--release"] + args.release if args.release else []) + (["--no-shim"] if args.no_shim else [])
    words += (["--again"] if args.again else []) + ([f"--timeout {args.timeout}"] if args.timeout != 900 else [])
    command = {"command": " ".join(words), "date": datetime.date.today().isoformat(), "shim": not args.no_shim, "releases": []}
    data["commands"].append(command)
    if not todo:
        say(f"{area}: nothing to run: each release asked for is in {args.out}")
        return
    work = tempfile.mkdtemp(prefix="ranges-")
    if os.path.realpath(work).startswith(os.path.realpath(ROOT) + os.sep):
        os.rmdir(work)
        sys.exit("ranges.py: the temporary directory would be in the repository; set TMPDIR to a place outside it")
    place = {r["version"]: n for n, r in enumerate(order)}
    try:
        for commit, versions in todo.items():
            started = datetime.datetime.now()
            files = {}
            for layout in layouts:
                files.update(run_layout(ROOT, layout, os.path.join(lib, commit), runner, node,
                                        None if args.no_shim else SHIM, args.timeout, work, args.keep))
            files = {path: files[stands[path]] for path in stands}
            for other in data["commands"][:-1]:
                other["releases"] = [v for v in other["releases"] if v not in versions]
            command["releases"] += versions
            data["releases"] = sorted([p for p in data["releases"] if p[0] not in versions] + [[v, commit] for v in versions],
                                      key=lambda pair: place[pair[0]])
            count = dict.fromkeys(STATES, 0)
            for item, paths in probes_of.items():
                outcome = item_outcome(paths, files)
                count[outcome[0]] += 1
                for version in versions:
                    data["items"][item][version] = outcome
            text = results_text(data)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            with open(out + ".part", "w", encoding="utf-8") as handle:
                handle.write(text)
            os.replace(out + ".part", out)
            seconds = (datetime.datetime.now() - started).total_seconds()
            say(f"{area} at {' and '.join(versions)}: {len(probes_of)} items: {count[HOLDS]} hold, {count[DIFFERS]} differ, "
                f"{count[NOT_RUN_ABLE]} could not run; {counted['run']} probe files in {len(layouts)} layouts, {seconds:.0f} s")
    finally:
        if not args.keep:
            shutil.rmtree(work, ignore_errors=True)
    say(f"{args.out}: {len(data['releases'])} releases, {len(text.encode())} bytes")


# ---- table, and check

def table_text(area, results, made, data, order, again=None, data_again=None):
    """ranges.toml for one area, from its opened results, and from a second sweep's where there is one."""
    versions = [r["version"] for r in order]
    out = [f"# The range of each item of Babylon Lite's {area} code that names a probe: the releases at which the probe holds.",
           f"# Made by `bench/ranges.py table {results}" + (f" --again {again}" if again is not None else "")
           + f"` on {made}, from " + ("those results files." if again is not None else "that results file."),
           "# Do not edit it by hand: `bench/ranges.py check` makes it again and compares.",
           f"# The order of the releases is in `{VERSIONS}`. The top of `bench/ranges.py` says what each key is.",
           "", f"results = {as_json(results)}"]
    if again is not None:
        out.append(f"again = {as_json(again)}")
    out.append(f"made = {made}")
    for item, at in data["items"].items():
        found = derive(versions, {version: outcome[0] for version, outcome in at.items()})
        if again is not None:
            other = data_again["items"].get(item, {})
            moved = [v for v in versions if v in at and v in other and at[v][0] != other[v][0]]
            if moved:
                found["unsteady"] = moved
        out += ["", "[[range]]", f"id = {as_json(item)}"]
        for key, value in found.items():
            if key in ("holes", "unsteady"):
                value = "[" + ", ".join(as_json(one) for one in value) + "]"
                out.append(f"{key} = {value}")
            else:
                out.append(f"{key} = {as_json(value)}")
    text = "\n".join(out) + "\n"
    back = tomllib.loads(text)
    if [r["id"] for r in back.get("range", [])] != list(data["items"]) or back["results"] != results:
        sys.exit(f"ranges.py: the TOML written for {area}'s ranges does not read back the same")
    return text


def not_a_second(results, data, again, data_again):
    """Why the results file `again` is no second sweep of `results`: the same probes at the same releases, run the
    same way. An empty list when it is one."""
    wrong = []
    if again == results:
        wrong.append("it is the results file itself")
    if data_again["releases"] != data["releases"]:
        wrong.append("it is not of the same releases, each at the same commit")
    if set(data_again["items"]) != set(data["items"]):
        wrong.append("it is not of the same items")
    if data_again["probes"] != data["probes"]:
        wrong.append("it did not run the same number of probes")
    if data_again["runner"] != data["runner"]:
        wrong.append("it was run with another runner")
    shims = [{c.get("shim") for c in d["commands"] if isinstance(c, dict) and c.get("releases")} for d in (data, data_again)]
    if shims[0] != shims[1]:
        wrong.append("the shim was not loaded as in the first sweep")
    return [f"{again}: it is no second sweep of {results}: {fault}" for fault in wrong]


def load_for_table(root, results, order):
    """(area, opened results, what is wrong), for a results file by its path from the root."""
    path = os.path.join(root, results)
    try:
        with open(path, encoding="utf-8") as handle:
            data, wrong = read_results(handle.read())
    except OSError as err:
        return None, None, [f"{results}: cannot be read: {err}"]
    if wrong:
        return None, None, [f"{results}: {fault}" for fault in wrong]
    area = data["area"]
    if area not in areas(root):
        return area, None, [f"{results}: {DISC} has no area {area}"]
    wrong = against(data, order, probed(root, area))
    if not data["releases"]:
        wrong.append("it holds no release")
    return area, data, [f"{results}: {fault}" for fault in wrong]


def table(args):
    root = os.path.abspath(args.root)
    order, _, wrong = read_versions(root)
    if wrong:
        sys.exit("ranges.py: " + "\nranges.py: ".join(wrong))
    made, done = {}, datetime.date.today().isoformat()

    def opened(file):
        results = os.path.relpath(os.path.realpath(os.path.abspath(file)), os.path.realpath(root))
        if results.startswith(".."):
            sys.exit(f"ranges.py: {file} is not in {root}; a table names its results file by its path from there")
        results = results.replace(os.sep, "/")
        area, data, wrong = load_for_table(root, results, order)
        if wrong:
            sys.exit("ranges.py: nothing was written: " + "\nranges.py: ".join(wrong[:20]))
        return area, results, data

    second = {}
    for file in args.again or []:
        area, results, data = opened(file)
        if area in second:
            sys.exit(f"ranges.py: two second sweeps are of {area}; nothing was written")
        second[area] = (results, data)
    firsts = [opened(file) for file in args.runfiles]
    for area in second:
        if area not in [a for a, _, _ in firsts]:
            sys.exit(f"ranges.py: a second sweep is of {area}, and no results file is; nothing was written")
    for area, results, data in firsts:
        if area in made:
            sys.exit(f"ranges.py: two results files are of {area}; nothing was written")
        if area in second:
            wrong = not_a_second(results, data, *second[area])
            if wrong:
                sys.exit("ranges.py: nothing was written: " + "\nranges.py: ".join(wrong))
        made[area] = (table_text(area, results, done, data, order, *second.get(area, (None, None))), data)
    for area, (text, data) in made.items():
        with open(os.path.join(root, ranges_path(area)), "w", encoding="utf-8") as handle:
            handle.write(text)
        ranges = tomllib.loads(text)["range"]
        every = sum(1 for r in ranges if r.get("earliest") == order[0]["version"] and r.get("latest") == order[-1]["version"]
                    and "holes" not in r)
        say(f"{ranges_path(area)}: {len(ranges)} ranges from {len(data['releases'])} releases: {every} hold at every release "
            f"of the order, {sum(1 for r in ranges if 'holds' in r)} hold nowhere, {sum(1 for r in ranges if 'holes' in r)} have a hole"
            + (f", {sum(1 for r in ranges if 'unsteady' in r)} did not come out the same in the second sweep" if area in second else ""))


def check_tree(root):
    """(what is wrong, the line that says what was checked)."""
    order, left, wrong = read_versions(root)
    if wrong:
        return wrong, ""
    versions = {r["version"] for r in order}
    with_probes = [area for area in areas(root) if probed(root, area)]
    have = [area for area in with_probes if os.path.isfile(os.path.join(root, ranges_path(area)))]
    said = f"{VERSIONS}: {len(order)} releases in the order, {len(left)} left out"
    if not have:
        return [], "".join(f"no ranges yet for {area}\n" for area in with_probes) + said + "; no area has a ranges.toml yet"
    count = 0
    for area in with_probes:
        name = ranges_path(area)
        if area not in have:
            wrong.append(f"{name}: it is not there, and {ranges_path(have[0])} is: every area with probes needs one")
            continue
        text = open(os.path.join(root, name), encoding="utf-8").read()
        try:
            held = tomllib.loads(text)
        except tomllib.TOMLDecodeError as err:
            wrong.append(f"{name}: cannot be read: {err}")
            continue
        results, made = held.get("results"), held.get("made")
        if not isinstance(results, str) or not isinstance(made, datetime.date) or not isinstance(held.get("range"), list):
            wrong.append(f"{name}: it should have `results`, the path of a results file, `made`, a day, and `[[range]]` tables")
            continue
        probes_of = probed(root, area)
        ids = [r.get("id") for r in held["range"]]
        for item in probes_of:
            if item not in ids:
                wrong.append(f"{name}: {item} names a probe, and has no range")
        for item in sorted({i for i in ids if i not in probes_of}, key=str):
            wrong.append(f"{name}: {item} has a range, and is not an item that names a probe")
        for item in sorted({i for i in ids if ids.count(i) > 1}, key=str):
            wrong.append(f"{name}: {item} has two ranges")
        for r in held["range"]:
            holes, moved = r.get("holes", []), r.get("unsteady", [])
            if not (isinstance(holes, list) and all(isinstance(hole, list) for hole in holes) and isinstance(moved, list)):
                wrong.append(f"{name}: {r.get('id')}: `holes` and `unsteady` should be lists")
                continue
            named = [r.get(k) for k in ("earliest", "latest") if k in r] + [v for hole in holes for v in hole[:2]] + list(moved)
            for version in named:
                if version not in versions:
                    wrong.append(f"{name}: {r.get('id')} names {version}, which is not in the order of {VERSIONS}")
        if os.path.isabs(results) or results.startswith(".."):
            wrong.append(f"{name}: `results` should be a path from the repository's root")
            continue
        found_area, data, faults = load_for_table(root, results, order)
        wrong += faults
        if faults:
            continue
        again, data_again = held.get("again"), None
        if again is not None:
            if not isinstance(again, str) or os.path.isabs(again) or again.startswith(".."):
                wrong.append(f"{name}: `again` should be a path from the repository's root")
                continue
            again_area, data_again, faults = load_for_table(root, again, order)
            wrong += faults
            if faults:
                continue
            if again_area != area:
                wrong.append(f"{name}: its second sweep is of {again_area}")
                continue
            faults = not_a_second(results, data, again, data_again)
            wrong += [f"{name}: {fault}" for fault in faults]
            if faults:
                continue
        else:
            beside = os.path.dirname(results) + "/results-again.json"
            try:
                with open(os.path.join(root, beside), encoding="utf-8") as handle:
                    its_area = json.load(handle).get("area")
            except (OSError, ValueError, AttributeError):
                its_area = None
            if its_area == area:
                wrong.append(f"{name}: {beside} is there, a second sweep of {area}, and the table does not name it in `again`")
                continue
        if found_area != area:
            wrong.append(f"{name}: its results file is of {found_area}")
        elif table_text(area, results, made.isoformat(), data, order, again, data_again) != text:
            command = f"ranges.py table {results}" + (f" --again {again}" if again else "")
            wrong.append(f"{name}: it is not what `{command}` makes")
        count += len(ids)
    return wrong, (f"{count} ranges in {len(have)} areas, each as `table` makes it from the results file it names; every item "
                   f"with a probe has one; {said}")


def check(args):
    wrong, said = check_tree(os.path.abspath(args.root))
    for line in wrong:
        print(f"WRONG {line}")
    print(said if not wrong else f"{len(wrong)} WRONG")
    sys.exit(1 if wrong else 0)


# ---- selfcheck

def selfcheck(args):
    wrong = []

    def must(what, got, want):
        if got != want:
            wrong.append(f"{what}: got {got!r}, and it should be {want!r}")

    h, d, c = HOLDS, DIFFERS, NOT_RUN_ABLE
    order = ["r1", "r2", "r3", "r4", "r5", "r6"]

    def at(*states):
        return {version: state for version, state in zip(order, states) if state}

    must("holds everywhere", derive(order, at(h, h, h, h, h, h)),
         {"earliest": "r1", "latest": "r6", "before": NOTHING_EARLIER, "after": NOTHING_LATER, "checked": 6})
    must("holds nowhere", derive(order, at(d, d, c, c, d, c)), {"holds": NOWHERE, "checked": 6})
    must("an end seen by differs", derive(order, at(d, d, h, h, h, h)),
         {"earliest": "r3", "latest": "r6", "before": DIFFERS, "after": NOTHING_LATER, "checked": 6})
    must("an end at could not run", derive(order, at(h, h, h, c, d, d)),
         {"earliest": "r1", "latest": "r3", "before": NOTHING_EARLIER, "after": NOT_RUN_ABLE, "checked": 6})
    must("both ends inside", derive(order, at(c, d, h, h, c, d)),
         {"earliest": "r3", "latest": "r4", "before": DIFFERS, "after": NOT_RUN_ABLE, "checked": 6})
    must("a hole", derive(order, at(h, d, d, c, h, h)),
         {"earliest": "r1", "latest": "r6", "before": NOTHING_EARLIER, "after": NOTHING_LATER, "checked": 6,
          "holes": [["r2", "r3", DIFFERS], ["r4", "r4", NOT_RUN_ABLE]]})
    must("each end one release from the edge", derive(order, at(c, h, h, h, h, d)),
         {"earliest": "r2", "latest": "r5", "before": NOT_RUN_ABLE, "after": DIFFERS, "checked": 6})
    must("holds at one release", derive(order, at(d, d, d, h, c, c)),
         {"earliest": "r4", "latest": "r4", "before": DIFFERS, "after": NOT_RUN_ABLE, "checked": 6})
    must("releases not run", derive(order, at(None, h, None, h, None, None)),
         {"earliest": "r2", "latest": "r4", "before": NOT_RUN, "after": NOT_RUN, "checked": 2, "holes": [["r3", "r3", NOT_RUN]]})
    must("run nowhere", derive(order, {}), {"holds": NOWHERE, "checked": 0})
    for one in STATES:
        for two in STATES:
            want = h if (one, two) == (h, h) else d if d in (one, two) else c
            must(f"two probes, {one} and {two}", combine([one, two]), want)
    must("one probe", [combine([s]) for s in STATES], list(STATES))
    files = {"p/a.test.ts": (c, "t1", "TypeError: f is not a function"), "p/b.test.ts": (d, "t2", "AssertionError: expected 1 to be 2"),
             "p/c.test.ts": (h, "", "")}
    must("the failure kept is of the first probe with the item's outcome", item_outcome(["p/a.test.ts", "p/b.test.ts"], files),
         [d, "p/b.test.ts", "t2", "AssertionError: expected 1 to be 2"])
    must("an item that holds keeps no failure", item_outcome(["p/c.test.ts"], files), [h])
    # The rule of notes.py, which this tool asks: one made-up report entry of each kind.

    def test(status, message=""):
        return {"status": status, "fullName": "t", "failureMessages": [message]}

    must("every test passed", notes._judge_file({"assertionResults": [test("passed")]})[0], h)
    must("a failed assertion", notes._judge_file({"assertionResults": [test("passed"), test("failed", "AssertionError: expected 1 to be 2")]})[0], d)
    must("another error", notes._judge_file({"assertionResults": [test("failed", "TypeError: f is not a function")]})[0], c)
    must("a file that did not load", notes._judge_file({"message": "Error: Cannot find module", "assertionResults": []})[0], c)
    must("a file not in the report", notes._judge_file(None)[0], c)
    # Which helper files a probe may name.
    beside = {"_lib.ts": b"export const x = 1;", "_gltf.ts": b'import { x } from "./_lib";', "helpers.ts": b"", "other.ts": b""}
    must("a helper named through another", reached('import { g } from "./_gltf";', beside), {"_gltf.ts", "_lib.ts"})
    must("the three ways to helpers.ts", [reached(f'import "{s}";', beside) for s in ("#helpers", "../helpers.js", "../../app/checks/helpers.ts")],
         [{"helpers.ts"}] * 3)
    must("the library is no helper", reached('import "@babylonjs/lite"; import "../../babylon-lite/packages/babylon-lite/src/other";', beside), {"other.ts"})

    # A made-up tree: releases r1 to r6, r4 and r5 on one commit, and one release left out between r2 and r3.

    def commit(n):
        return f"{n:040x}"

    releases = [("r1", 1, None), ("r2", 2, None), ("r3", 3, None), ("r4", 4, None), ("r5", 4, None), ("r6", 6, None), ("r2-odd", 9, "made up")]
    versions_text = "".join(f'[[release]]\nversion = "{v}"\ndate = 2026-01-0{n}T00:00:00Z\ncommit = "{commit(n)}"\n'
                            + (f'left_out = "{why}"\n' if why else "") + "\n" for v, n, why in releases)
    items_text = ('[[item]]\nid = "wide"\nprobes = ["p/wide.test.ts"]\n\n[[item]]\nid = "late"\nprobes = ["p/late.test.ts", "q/late.test.ts"]\n\n'
                  '[[item]]\nid = "never"\nprobes = ["p/never.test.ts"]\n\n[[item]]\nid = "no-probe"\ntext = "It has none."\n')
    fail = [d, "p/late.test.ts", "it is late", "AssertionError: expected 1 to be 2"]
    died = [c, "p/never.test.ts", "", "<probes>/never.test.ts: Cannot find module"]
    ran = ["r1", "r2", "r3", "r4", "r5", "r6"]
    data = {"area": "one", "runner": {"node": "1.0.0"}, "probes": {"named": 4, "run": 4},
            "commands": [{"command": "python3 bench/ranges.py run one --lib LIB --runner RUNNER --out FILE", "date": "2026-01-07",
                          "shim": True, "releases": list(ran)}],
            "releases": [[v, commit(n)] for v, n, why in releases if not why],
            "items": {"wide": {v: [h] for v in ran}, "late": {v: ([h] if v in ("r3", "r6") else fail) for v in ran},
                      "never": {v: died for v in ran}}}
    with tempfile.TemporaryDirectory(prefix="ranges-selfcheck-") as root:
        results = "runs/babylon-lite/one/a-run/results.json"
        for area in ("one", "two"):
            os.makedirs(os.path.join(root, os.path.dirname(items_path(area))))
            with open(os.path.join(root, items_path(area)), "w", encoding="utf-8") as handle:
                handle.write(items_text)
        os.makedirs(os.path.join(root, os.path.dirname(results)))

        def write(path, text):
            with open(os.path.join(root, path), "w", encoding="utf-8") as handle:
                handle.write(text)

        def faults(what, fragment=None):
            found, _ = check_tree(root)
            if fragment is None:
                must(what, found, [])
            elif not any(fragment in fault for fault in found):
                wrong.append(f"{what}: `check` should have said \"{fragment}\", and said {found!r}")

        # Probe files that are copies: one run stands for both only where the helpers they name are the same.
        os.makedirs(os.path.join(root, "above", "p"))
        os.makedirs(os.path.join(root, "m"))
        write("above/scene-helpers.ts", "export const s = 1;")
        for directory, lib in (("above/p", "export const x = 1;"), ("m", "export const x = 2;")):
            write(f"{directory}/_lib.ts", lib)
            write(f"{directory}/same.ts", "export const y = 1;")
            write(f"{directory}/a.test.ts", 'import { y } from "./same";')
            write(f"{directory}/b.test.ts", 'import { x } from "./_lib";')
            write(f"{directory}/vitest.config.ts", "export default {};")
        layouts, stands = plan_layouts(root, "one", {"a": ["above/p/a.test.ts", "m/a.test.ts"], "b": ["m/b.test.ts", "above/p/b.test.ts"]})
        must("a copy is run once, and a copy whose helper differs is run too", stands,
             {"above/p/a.test.ts": "above/p/a.test.ts", "m/a.test.ts": "above/p/a.test.ts",
              "above/p/b.test.ts": "above/p/b.test.ts", "m/b.test.ts": "m/b.test.ts"})
        must("what each layout runs, and what is put beside", [(d, names, sorted(beside)) for d, names, beside in layouts],
             [("above/p", ["a.test.ts", "b.test.ts"], ["_lib.ts", "same.ts", "scene-helpers.ts"]), ("m", ["b.test.ts"], ["_lib.ts", "same.ts"])])
        write(VERSIONS, versions_text)
        order_, left, found = read_versions(root)
        must("the made-up versions.toml", found, [])
        must("a release left out is not in the order", ([r["version"] for r in order_], [r["version"] for r in left]), (ran, ["r2-odd"]))
        must("two releases of one commit", by_commit(order_)[commit(4)], ["r4", "r5"])
        text = results_text(data)
        must("one line for each item", sum(1 for row in text.splitlines() if row.startswith('  "')), 3)
        must("a stretch ends where the outcome changes", json.loads(text)["items"]["late"],
             [["r1", "r2"] + fail, ["r3", "r3", h], ["r4", "r5"] + fail, ["r6", "r6", h]])
        opened, found = read_results(text)
        must("the results file, read back", (found, opened and opened["items"]), ([], data["items"]))
        must("the results, against the tree", against(opened, order_, probed(root, "one")), [])
        faults("no ranges anywhere passes")
        must("no ranges anywhere says so", check_tree(root)[1].splitlines()[:2], ["no ranges yet for one", "no ranges yet for two"])
        write(results, text)
        made = table_text("one", results, "2026-01-08", opened, order_)
        ranges = {r["id"]: r for r in tomllib.loads(made)["range"]}
        must("the table: holds at every release", ranges["wide"],
             {"id": "wide", "earliest": "r1", "latest": "r6", "before": NOTHING_EARLIER, "after": NOTHING_LATER, "checked": 6})
        must("the table: a hole over two releases of one commit; the release before the earliest is r2, not the one left out",
             ranges["late"], {"id": "late", "earliest": "r3", "latest": "r6", "before": DIFFERS, "after": NOTHING_LATER,
                              "checked": 6, "holes": [["r4", "r5", DIFFERS]]})
        must("the table: holds nowhere", ranges["never"], {"id": "never", "holds": NOWHERE, "checked": 6})
        must("the table has no range for an item with no probe, or a release left out", ("no-probe" in made, "r2-odd" in made), (False, False))
        write(ranges_path("one"), made)
        faults("one area has ranges and another has none", "it is not there")
        data_two = dict(data, area="two")
        write("runs/babylon-lite/one/a-run/two.json", results_text(data_two))
        made_two = table_text("two", "runs/babylon-lite/one/a-run/two.json", "2026-01-08", read_results(results_text(data_two))[0], order_)
        write(ranges_path("two"), made_two)
        faults("every area has its ranges")
        must("what `check` says", check_tree(root)[1].startswith("6 ranges in 2 areas"), True)
        # A second sweep marks what did not come out the same twice, and changes no range.
        second = "runs/babylon-lite/one/a-run/results-again.json"
        data_again = dict(data, items=dict(data["items"], late={v: ([h] if v == "r6" else fail) for v in ran}))
        write(second, results_text(data_again))
        twice = table_text("one", results, "2026-01-08", opened, order_, second, read_results(results_text(data_again))[0])
        ranges_twice = {r["id"]: r for r in tomllib.loads(twice)["range"]}
        must("a second sweep: the range is still the first sweep's, and the release that moved is marked", ranges_twice["late"],
             dict(ranges["late"], unsteady=["r3"]))
        must("a second sweep: an item that came out the same has no mark", (ranges_twice["wide"], ranges_twice["never"]),
             (ranges["wide"], ranges["never"]))
        must("a second sweep is named in the table", tomllib.loads(twice)["again"], second)
        write(ranges_path("one"), twice)
        faults("a table with a second sweep")
        write(ranges_path("one"), twice.replace('unsteady = ["r3"]', 'unsteady = ["r4"]'))
        faults("a mark changed by hand", "it is not what")
        write(ranges_path("one"), twice.replace(f'again = "{second}"', 'again = "runs/babylon-lite/one/a-run/two.json"'))
        faults("a second sweep of another area", "its second sweep is of two")
        write(ranges_path("one"), twice.replace('unsteady = ["r3"]', 'unsteady = 5'))
        faults("a mark of another kind", "should be lists")
        write(ranges_path("one"), made)
        faults("a second sweep beside the results that the table does not name", "does not name it in `again`")
        # What is no second sweep: the file itself, other releases, other items, another runner, another shim.
        again_ = read_results(results_text(data_again))[0]
        must("a second sweep as it must be", not_a_second(results, opened, second, again_), [])
        for what, other_, word in (
                ("the results file itself", (results, opened), "the results file itself"),
                ("a second sweep that was stopped", (second, dict(again_, releases=again_["releases"][:2])), "same releases"),
                ("a second sweep of other items", (second, dict(again_, items={"wide": again_["items"]["wide"]})), "same items"),
                ("a second sweep with another runner", (second, dict(again_, runner={"vitest": "9.9.9"})), "another runner"),
                ("a second sweep with the shim another way",
                 (second, dict(again_, commands=[dict(c, shim=not c.get("shim")) for c in again_["commands"]])), "shim")):
            got = not_a_second(results, opened, *other_)
            must(what + " is refused", bool(got) and any(word in line for line in got), True)
        os.remove(os.path.join(root, second))
        write(ranges_path("one"), made)
        write(ranges_path("one"), made.replace('before = "differs"', 'before = "could not run"'))
        faults("a range changed by hand", "it is not what")
        write(ranges_path("one"), made + '\n[[range]]\nid = "no-probe"\nholds = "nowhere"\nchecked = 6\n')
        faults("a range for an item with no probe", "no-probe has a range")
        write(ranges_path("one"), made.replace('[[range]]\nid = "never"\nholds = "nowhere"\nchecked = 6\n', ""))
        faults("an item with a probe and no range", "never names a probe, and has no range")
        write(ranges_path("one"), made.replace('earliest = "r3"', 'earliest = "r2-odd"'))
        faults("a release that is not in the order", "r2-odd, which is not in the order")
        write(ranges_path("one"), made)
        swapped = dict(data, releases=[data["releases"][1], data["releases"][0]] + data["releases"][2:])
        write(results, results_text(swapped))
        faults("results whose releases are out of order", "not in the order")
        other = dict(data, releases=[["r1", commit(7)]] + data["releases"][1:])
        write(results, results_text(other))
        faults("results that give a release another commit", "is of commit")
        split = dict(data, items=dict(data["items"], late={v: ([h] if v in ("r3", "r5", "r6") else fail) for v in ran}))
        write(results, results_text(split))
        faults("two outcomes at one commit", "are one commit")
        write(results, text.replace('  "never": ', '  "nobody": '))
        faults("results for an id that is no item", "nobody is in it")
        write(results, text.replace("<probes>/never.test.ts", "/tmp/somewhere/never.test.ts"))
        faults("a path of some machine in the results", "a path of some machine")
        write(results, text)
        faults("the tree as it was")
    try:
        results_text(dict(data, items=dict(data["items"], never={v: died[:3] + ["/home/someone/never.test.ts: no"] for v in ran})))
        wrong.append("results that would hold a path of this machine were written")
    except SystemExit:
        pass
    strip = notes.Stripper([("/tmp/work/layout-1/app/checks", "<probes>"), ("/tmp/lib/abc/packages/babylon-lite", "<library>")])
    must("a path is cut to its probes directory, its library, or its last part",
         cut(strip, "Error: no '/tmp/lib/abc/packages/babylon-lite/src/a.ts' from /tmp/work/layout-1/app/checks/n1.test.ts, /home/someone/else/x.ts"),
         "Error: no '<library>/src/a.ts' from <probes>/n1.test.ts, …/x.ts")
    must("a long line is cut", len(cut(strip, "x" * 1000)), LONGEST + 2)
    for line in wrong:
        print(f"WRONG {line}")
    print("a range from made-up outcomes, a technique's outcome from its probes', the copies run once, the results file written and "
          "read, and what `check` catches in a made-up tree: each as it must be" if not wrong else f"{len(wrong)} WRONG")
    sys.exit(1 if wrong else 0)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    one = sub.add_parser("export", help="write the library at each release's commit into LIB/<commit>")
    one.add_argument("--clone", required=True, metavar="DIR", help="a clone of https://github.com/BabylonJS/babylon-lite")
    one.add_argument("--out", required=True, metavar="LIB", help="where each commit's files go")
    one.add_argument("--release", nargs="+", action="extend", metavar="V", help="only these releases (default: every release in the order)")
    two = sub.add_parser("run", help="run one area's probes at each release",
                         epilog=notes.CHECK_HELP, formatter_class=argparse.RawDescriptionHelpFormatter)
    two.add_argument("area")
    two.add_argument("--lib", required=True, help="LIB, as `export` made it")
    two.add_argument("--runner", required=True, help="a directory that holds node_modules with vitest")
    two.add_argument("--out", required=True, metavar="FILE", help="the results file, made or added to")
    two.add_argument("--release", nargs="+", action="extend", metavar="V", help="only these releases (default: every release in the order)")
    two.add_argument("--no-shim", action="store_true", help="do not load bench/webgpu-flags.mjs")
    two.add_argument("--again", action="store_true", help="run a release again when the results file has it")
    two.add_argument("--timeout", type=int, default=900, help="seconds vitest may take in one layout (default 900)")
    two.add_argument("--keep", action="store_true", help="keep each layout, and print where it is")
    three = sub.add_parser("table", help="make each area's ranges.toml from its results file")
    three.add_argument("runfiles", nargs="+", metavar="RUNFILE")
    three.add_argument("--again", nargs="+", action="extend", metavar="RUNFILE",
                       help="the results file of a second sweep of an area: marks the releases where its outcome is another")
    three.add_argument("--root", default=ROOT, help="a tree to use in place of the repository, for a trial")
    four = sub.add_parser("check", help="hold each ranges.toml to its results file, the techniques and versions.toml")
    four.add_argument("--root", default=ROOT, help="a tree to use in place of the repository, for a trial")
    sub.add_parser("selfcheck", help="try the rules on made-up outcomes")
    args = parser.parse_args()
    {"export": export, "run": run, "table": table, "check": check, "selfcheck": selfcheck}[args.command](args)


if __name__ == "__main__":
    main()
