"""Make one file a drill for the readers: the message, the four things, and every graded entry with the check's verdicts.
Usage: bundle.py RUN OUT"""
import json, os, re, sys
run, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
drills = json.load(open(os.path.join(run, "set", "drills.json")))["drills"]
T = json.load(open(os.path.join(run, "set", "terms.json"))); T = T["terms"] if isinstance(T, dict) else T
terms = {t["name"]: t for t in T}
arms = list(json.load(open(os.path.join(run, "run.json")))["arms"])
for d in drills:
    g = d["id"]
    lines = [f"# Drill {g}", "", "## The newcomer's message", "", open(os.path.join(run, "set", "messages", g + ".md")).read().strip(), "",
             "## The four things the check looks at", ""]
    for t in d["things"]:
        words = ", ".join(w for w, _ in terms[t["name"]]["words"])
        lines.append(f"- project name `{t['name']}` ({terms[t['name']]['is']}). The message calls it `{t['word']}`. "
                     f"The check wants the name in the entry and none of: {words}.")
    lines += ["", "## The entries", ""]
    n = 0
    for arm in arms:
        for k in (1, 2, 3):
            place = os.path.join(run, "tries", arm, g, str(k))
            grade = os.path.join(place, "grade.json")
            if not os.path.isfile(grade):
                continue
            each = json.load(open(grade)).get("each") or {}
            entry = os.path.join(place, "app", "log", "entry.md")
            text = open(entry).read().strip() if os.path.isfile(entry) else "(no entry was written)"
            n += 1
            lines.append(f"### {arm}/{g}/{k}")
            lines.append("")
            for name, state in each.items():
                m = re.search(r"thing: (.+?) \[", name)
                label = f"thing `{m.group(1)}`" if m else name.split(" ", 1)[1].split(":")[0]
                lines.append(f"- check, {label}: {'PASSED' if state == 'passed' else 'FAILED'}")
            lines += ["", "```", text, "```", ""]
    open(os.path.join(out, g + ".md"), "w").write("\n".join(lines))
    print(g, n, "entries")
