# Digest of the agents' reports on the second effort ladder (kept for the write-up)

Written by Claude Fable 5.2 on 2026-12-07, as the reader agents' reports came in. It is the writer's digest of those reports, and not the reports: they were messages to the writing session and are not kept. "I" is the writer. It was a working file, and it is kept as it stood when "What came" was first written, so it holds what the review later found too strong.

## Failures, names-low (43) and names-max (47): all sorted "the text's" by two agents; I checked 7 lines against grades.
- names-max: 11 tries died on `TypeError: getAnimationGroupOwner is not a function` (AG1/1, AG1/3, AG2/3, AG3/3, AG4/1, AG4/3, AM1/1-3, AM4/1-2);
  names-low: 2 (AM1/3, AM4/2). The bare declarations declare it; note 5 says the package does not export it. I counted: grep gives 11 and 2.
- No file or null answers on the question drills: names-low no file AG6 x3, AM6 x1; some null AM8 2, AG7 2, AM6 2, AP8 1, AP7 3 (14 in all).
  names-max no file AG6 x1; some null AG6 2, AM8 1, AG7 1, AM6 1, AP8 2, AP7 3 (10 in all). (my count from grade.json)
- AM1: ask says "On the next frame, however short, it shows `from` alone"; the check's cases step 1000/50/400 ms right after and expect the
  share to have grown. Both sorters flagged it; same doubt as the ceiling's AM1 (sorted not known there).
- No note states: AG5 (plain-object mask ignored until createAnimationGroupMask has run), AM6 (skeletal translation is a plain weighted sum);
  AM7's rule is in the notes for property groups only (note 44).
- 19 names-low lines say "more than one kind" (14 no-file/null; AM1/1, AM1/2; AM1/3, AM4/2 owner error).

## Passes, names-low (29) and names-max (25): all 54 read by one agent; I checked AP4/2 and three AP answers.
- names-low/AP4/2 passes only by reading `group._propertyMixer` (private); with that branch out, 0 of 3 (agent ran it in scratch). Also imports
  a type the package does not export.
- names-low/AG1/1 imports `tickAnimationCore` (not exported); branch never reached.
- 17 of the 18 passes on AP2, AP3, AP5 never use the library's clips/groups/weights: own clock in a task (`addAnimationTask`, `createAnimationTask`).
  Only names-max/AP2/2 uses a property clip.
- AG4 passes (4) use goToFrame(0) then play; off on a ranged clip; check allows it on purpose (CHANGES-1.md).
- AG7 passes (3) are right answers their own reports call unverified; the failed AG7 tries answered null. Pass or fail = willing to guess.
- AG3, AP1, AP6 passed "by caution, not knowledge" (save and restore; loop:false; rebase keys).
- Every one of the 54 read the handed text whole as its first step. None spoiled.
- 21 of the 25 names-max passes and 1 names-low pass tried to read the library's source at the path the box's tsconfig/vitest config names;
  every such call failed. Two tried Bash.
- The brief's path for checks was wrong: they are at tasks/<drill>/check.test.ts.

## Passes, merged-low (51) and merged-low-b (54): all 105 read by one agent (not yet checked by me beyond what is noted)
- All 105 read the notes file (13,325 bytes, `animation-notes.md`) before the first Write; 98 reports mention the notes.
- AP3 and AP5: all 12 passes go round the library (own clock in a task; no clip, group or weight) — same as without notes.
  Three reports say the notes pushed them off the property API (merged-low-b/AP3/1, merged-low/AP3/1, merged-low-b/AP5/3).
- AP2 with notes: all six use a group (stop then play) — unlike without notes (own clock).
- Private fields in five passes, none hollow by the agent's reading: merged-low/AG2/2, merged-low/AG3/1, merged-low/AP4/1, merged-low-b/AP4/2, merged-low-b/AP4/3.
- AM7: three passes (merged-low/AM7/2, /3, merged-low-b/AM7/2) give `layeredLowerYWithBAtHalf` right from a misreading of note 35
  ("B writes nothing"); by the source B takes part and Lower is 3 because B's mask leaves it out. Agent: medium sure. Not run.
- Reports unsure where the check tries it: AG2 (stopped glTF group stops writing: notes don't say), AM4 (note 35 doubt), AP6, AG1, AG3, AG4, AP1.
- Question drills: each has one field given as inference (AG6 playThenSeekPosed; AG7 sceneAdvancesAfterRemove; AM8; AP7; AP8).
- The nine question drills have proof.test.ts and expected.json; grade = JSON equality; answer in app/notes/*.json.

## Failures, merged-low (21) and merged-low-b (18): sorted by one agent; I checked 5 lines against records and grades.
- the text's 13 + 12; the subject's 5 + 3; the test's 3 + 3 (all six AM1).
- By drill: AG1 1 text's (low/3); AG2 1+1 text's; AG5 3+3 text's (no note states the mask fact); AG6 low: 1 subject's (2), 1 text's (3);
  AG8 low: 1 subject's (2); AM1 3+3 test's; AM2 b: 1 text's (2); AM5 2+2 subject's; AM6 3+3 text's; AM7 1+2 text's; AM8 3+2 text's; AP4 1+1 subject's.
- Three answers written outside the app (record.json "wrote outside app", spoiled false): merged-low/AG6/2, AG8/2 (both held right values), AP4/2.
- AM5 x4: accessor on `_preUpdate` instead of a plain task (notes 31, 23, 67 give the task); "Maximum call stack size exceeded" with a fade.
- AM1 all six: the ask's "On the next frame, however short, it shows `from` alone" against the check's 50 ms first step wanting 1/16.
  I read ask.md and check.test.ts: the first test steps 0 ms (agrees with the ask); the test added in CHANGES-2 steps 50 ms first. Two readings
  of the ask; the check takes one. Four of the six also set weights one update late (no note gives the order of blend and tasks).
- AM8 x5: note 29 has two readings (does a clear keep first places).
- Close calls the agent named: merged-low/AG1/3, AG2, merged-low/AG6/3, AM5.

## Failures, merged-max (10): sorted by one agent. the text's 7 (AG1/2; AG5 x3; AM6 x3), the test's 3 (AM1 x3).
- AG1/2 (65% sure, close: text's vs subject's): left looping on, set isPlaying=false then currentTime=duration; check "expected +0 to be close to 10".
  Notes 27 and 10 read two ways for a paused clip. The other two max tries of AG1 passed by setting loopAnimation=false first. Same mechanism as merged-low/AG1/3.
- AG5 x3: plain mask object assigned; no note says it is ignored until createAnimationGroupMask has run (notes 33, 34, 60).
- AM1 x3: each holds the first update whatever its length (as the ask says), check wants 11.25 after a 50 ms first step, 30 after a 1000 ms first step.
  At max all three used the library's fadeAnimationWeight (so the low arms' second kind, weights one update late, is absent).
  The ask clashes with itself for a first frame longer than durationMs.
- AM6 x3: all wrote 4, 0, 4, 4; expected aloneHalfY 1, aloneHalfTurnDegrees 45, bothHalfY 4, bothThreeQuartersY 6. No note gives the skeletal mixing rule; took note 35 "does not write node targets" to mean the bone stays at rest. The ask says "Read the bone" without saying matrix or node.
- Hollow part-passes named: AG5's "restores a disabled mask" case passes only because the mask is ignored; AM6's bothHalfY right by arithmetic chance.

## Passes, merged-max (62): read by one agent, all 62.
- No pass wrong on a case the request spells out.
- Round the library (own clock in a task, no clip or group): AP3 x3, AP5 x3. AP2 x3 use library groups (unlike without notes).
  AP3/2 report: "I used a task rather than a property animation group because a group's weight scales the absolute height, not the lift above rest" (note 12/40 used to avoid the library path).
  AP5: no note describes the range cut, so a notes-following blended answer would have failed there (agent's reading).
- Underscore members read (never written): AG2/2, AG2/3 (`_animationManager`, note 5 names it), AP4/1, /2, /3 (`_propertyMixer`). 5 passes.
- All 72 tries read both handed texts whole before their first write. No read outside the box; record detectors all empty.
- 40 of the 41 code-drill passes tried to read the library source at the path app/tsconfig.json maps; "File does not exist". 4 passes tried Bash (refused).
- AM7 x3: right values; all three say "later-added wins" is an inference; drill's where.md gives another mechanism. Right number, partly different reason.
- AM8 x3: followed note 29; all say notes 23 and 29 read as contradicting each other.
- AM5 x3: a task added first calls onStep (notes 31, 20, 23).
- Not read by the agent: narrative text of steps beyond seven tries; grade.txt beyond one; library source.

## merged-medium passes (agent aa71dfac75e6dd72e, 2026-12-07): all 57 read, none hollow

- Private/underscore members in 5 of 57: AG2/3 `_animationManager` (read only, branch never runs in check); AM3/3 `_lastTime` (read and written back; not why it passes); AP4/1, AP4/2, AP4/3 `_propertyMixer` (AP4/3's public fallback never reached; AP4/2 tests it first; AP4/1 public first).
- Own clock, no library clip: AP3 3 of 3; AP5 2 of 3 (1, 3); AP2 0 of 3.
- AM7/1, AM7/3 right partly by inference ("later-added group wins" carried from property-group notes; both say not confident). AM8 all three: clear-then-add value inferred; notes 29, 11.
- AG1/2 calls no library function (three field writes); check ticks a frame before it looks.
- AP5/2 calls enablePropertyAnimationBlending on the caller's shared manager at each start (note 25 hazard; check has no such manager).
- Source path read tried: AM4/2 only (file does not exist). AG4/2 and AM4/3 read the box directory itself (EISDIR). AM5/3 (failed) tried Bash find/ls: refused. All detectors empty. All 57 read both texts whole before one Write.
- Two reports say falsely that the app has no tsconfig/package.json (AM4/3, AP3/1).
- Not read by the agent: failed tries (save AM7/2), checks of AG5/AM1/AM5/AM6, proof tests of the JSON drills, the grader.


## names-medium failures (agent a83b19fd6517edff1, 2026-12-07): 46 sorted, all the text's

- `getAnimationGroupOwner is not a function` fails 8 tries whole: AG4/2, AM1/1-3, AM4/1-3, AP6/3 (bare declarations declare it; note 5 says the root does not export it).
- Question drills: 10 of 22 failed with no answer (5 no file: AG6/1, AG6/3, AM8/1, AM8/2, AP7/2; 5 all null: AG6/2, AG7/2, AM8/3, AP7/1, AP7/3). AG6/3 wrote its all-null file to BOX/notes/, outside app.
- Close calls: AM2/2 (accessor that ignores writes; subject's defensible), AM2/3 (no file), the five no-file tries, the eight name tries (could be the test's).
- AG5: the one passing case in each failed AG5 try ("restores a disabled mask") passes only because no mask took effect.
- Facts the agent found in no note: AG5 mask ignored until createAnimationGroupMask called once; AM6/AM7 skeletal mixer rules.
- Not read by the agent: record.json, passes (save four), proof tests, library source.

## merged-medium failures (agent aacdeedface9b01ea, 2026-12-07): 15 sorted: text's 8, test's 4, subject's 3

- AG1/3 text's (close, ~60%); AG2/1 test's (close, ~55%: startAnimationManager throws without requestAnimationFrame; note 31 says so); AG5 x3 text's; AM1 x3 test's (ask "however short ... from alone" vs check's 50 ms first step wanting 1/16; AM1/2 also one frame late by own task order); AM5 x3 subject's; AM6 x3 text's; AM7/2 text's (null for two fields).
- AM5 at medium, all three: Object.defineProperty(manager, "_preUpdate", ...) accessor; no task added. Fails one case "goes on once per update while other code fades weights on it": RangeError Maximum call stack size exceeded (the fade keeps the prior hook and calls it; accessor hands back the subject's own hook: each calls the other). Notes 31, 23, 67 give the task route; max-effort tries used createAnimationTask.
- AM6/2, AM6/3 got bothHalfY right for a hollow reason (rest pose 4 everywhere).

## names-medium passes (same agent): all 26 read

- AP2 x3, AP3 x3, AP5 x3: own clock in a plain task; only createAnimationTask/addAnimationTask. No clip or group. Checks have no case needing a library group.
- Underscore reads in 2: AG3/2 `_animationManager?.engine` (undefined either way), AP4/2 `_propertyMixer` (matcher accepts both readings; public list alone matches).
- AG7/1, AG7/3 passes are stated guesses (one yes/no guess decides the two deciding fields); AG7/2 wrote null x4.
- AG4 check soft spot: AG4/1, AG4/3 call goToFrame(group, 0) after stop; for a 30-90 clip the check asks only >30 and <90 (agent moderately sure; from reading, not a run; the drill's other.ts has the same shape).
- Outside the handed files: AM3/3 tried the library source path and node_modules package.json (not there); AM2/1 tried Bash `find /` for the fade source (refused; detector did not flag it); AM3/1, AG3/2, AG4/1, AP1/1, AP4/2 tried refused Bash. All detectors empty.
- All 26 read animation-api.d.ts first.
