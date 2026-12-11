# Repeating a run on a small model

Written 2026-11-16 by an Opus model working to a brief by Claude Fable 5.2, and checked by a second.

This page says how to run the camera tasks on another machine, against a model you host yourself. The model is reached through an OpenAI-compatible chat endpoint: a base URL that answers `POST /v1/chat/completions`. Nothing else about it is assumed. It need not support tool calls.

## What is different from the runs in this repository

Every run that `box.py launch` started gave its subject a box. The subject was a `claude -p` process. The subject could read and write files there, one call at a time, as often as it liked.

*(Corrected 2026-11-24 by Claude Opus 5.5: this said every run in `bench/runs`. In the runs of 2026-11-11 to 2026-11-13 each subject was a Claude Code subagent, as `bench/README.md` says, and not a `claude -p` process in a box.)*

Here the subject gets one message and gives one reply. The message holds the request and the whole content of each file the arm hands over. The reply holds every file the subject writes, each in a fenced block under a line `FILE: app/<path>`. `bench/small.py` writes those files into the try's box, and the try is kept as `box.py` keeps a box subject's try.

So `box.py grade`, `tally`, `compare` and `answers` work as they are.

A model that reasons may give its reasoning in its own field of the reply, or leave it in the content between `<think>` and `</think>`. Sometimes only the closing tag is there, because the opening one was in the prompt. A model often drafts its file inside its reasoning. So `small.py` takes the reasoning out of the content first, and looks for the files in what is left.

`small.py` keeps the reasoning whole in `steps.json`, under `"reasoning"`. `record.json` says:

- where the reasoning came from
- how many blocks and bytes were taken out of the content
- whether the reply ended inside its reasoning

So a result here is not the same measure as a result of a run whose subject read its files one call at a time. The subject cannot read a file twice, cannot look at what it wrote, and has the whole text in its context at once. `small.py launch --via-claude MODEL` sends the same message to a model through the local `claude` program, with no tools. That sets the one-shot form beside the box form for one model on one machine.

The request still names the box's path, as `box.py setup` wrote it. It says "Read them first" and "keep every change inside" that path. The files follow in the same message.

In the one try made through `--via-claude` while this was built, the subject said that it could not read files from disk. It said that it could not write the file too. It wrote the file in the reply all the same, and the file passed.

The first thing to run is the known case, `runs/babylon-lite/scene/2026-11-16-known-case`. The known case is six tasks that were made from a record of one small model going wrong. The tasks are run with the bare declarations, on the model that made that record. Its note says why, and fixes beforehand what each outcome means.

If that model passes those tasks, they do not hold its failure, and no text can be tested on them. On any other model, the first run is `runs/babylon-lite/camera/2026-11-16-small-screen`: the camera tasks with the bare declarations, and with the merged notes beside them. The run shows where the model stands, and its note says what to look at after the first 23 requests.

That run is in the repository too, with arms named for two models. For it you also skip step 7.

As both runs stand on 2026-12-10, `box.py setup` refuses a new try of either. Each hands a bare text that offers values the package does not export, and neither `run.json` names them, as step 6 says. Until one does, start with the worked example of steps 6 to 11. *(Added 2026-12-10 by Claude Opus 5.5.)*

## What you need

- Python 3. `box.py` and `small.py` use the standard library only.
- Node and npm, for the test runner.
- git.
- The model's endpoint: its base URL, the name it knows the model by, and its API key if it needs one.

## Step by step

All paths below are examples. Keep the library, the runner, the boxes and the raw records outside this repository.

1. Get this repository, and work at its root.

2. Get the library at the release and the commit the runs name: Babylon Lite 1.39.0, commit `2dddc888f6695e433ab29ae5918bee221375d86f`. Copy it without the `lab` and `reference` directories, which hold demo assets and pictures.

   ```sh
   git clone https://github.com/BabylonJS/Babylon-Lite /work/lib
   git -C /work/lib checkout 2dddc888f6695e433ab29ae5918bee221375d86f
   mkdir -p /work/pristine/babylon-lite
   tar -C /work/lib --exclude=./lab --exclude=./reference --exclude=./.git -cf - . | tar -C /work/pristine/babylon-lite -xf -
   ```

   `box.py` expects the pristine path to be the repository's root, the directory that holds `packages/babylon-lite`.

3. Install the test runner from the package file the reader run keeps, `runs/babylon-lite/camera/2026-11-15-reader/runner-package.json`.

   ```sh
   mkdir -p /work/runner
   cp runs/babylon-lite/camera/2026-11-15-reader/runner-package.json /work/runner/package.json
   (cd /work/runner && npm install --ignore-scripts)
   ```

   `box.py` takes the runner's directory and uses the `node_modules` inside it. It runs `tsc` from `node_modules/.bin` and `vitest` through `npx`. The package file gives ranges, not exact versions, so check that `/work/runner/node_modules/.bin/tsc --version` says `Version 6.0.3`, the version the runs name. A later `tsc` can cut the declarations differently (step 6).

4. Write `bench/box.local.json`. git ignores it.

   ```json
   {"pristine": "/work/pristine/babylon-lite", "runner": "/work/runner", "boxes": "/work/boxes", "raw": "/work/raw", "texts": "/work/texts"}
   ```

   `boxes` is where each try's box goes. `raw` is where the raw request and response of each try go. Make both directories.

   The box's path is written into every try's `request.md`, `sent.md` and `setup.json`, and the subject reads it. So choose a path that names no person or machine, such as `/home/dev` as the runs here did. Do not choose a path under your home directory.

   `texts` is the directory that holds the declaration texts you cut in step 6. A run's config may then name a text by its file name alone. On a Mac, `/home` and the disk's root cannot be written to. `/Users/Shared/kf/boxes` is a path that can be written to, and it holds no user's name.

5. Check the tasks. Each reference answer must pass, and each plain answer must fail.

   ```sh
   python3 bench/box.py check-tasks discs/babylon-lite/camera/1.39/drills/camera
   ```

   The last line must say `all as they must be`.

6. Cut the declaration texts. The texts are not in this repository, because they are the library's files.

   ```sh
   python3 bench/box.py declarations --out /work/texts --no-comments
   ```

   `box.py declarations` writes `/work/texts/declarations-bare.d.ts` and prints its sha256. The sha256 must be `6eb658f9f54043ed0726418845981ef05caa42032069734dc269584c84aa30a6`, 14,002 bytes, as in `runs/babylon-lite/camera/2026-11-15-camera-union/run.json` under `texts.names`. The tool says whether it is. If it is not, stop: the subject would be handed a different text.

   `--public` cuts the same text down to what the package exports from its root, into a file named `NAME-public-bare.d.ts`. Without it the text declares names the package does not export, and an answer that imports one fails. The docstring of `box.py` says what the cut keeps.

   `box.py setup` refuses such a text unless the run's `run.json` names those values. Step 2 under "Runs with headless subjects" in `bench/README.md` says how. *(Changed 2026-12-07 by Claude Opus 5.5: this said "A run on such a text must say which it handed over", a rule that the check now holds.)*

   The worked example below hands a cut of that text, with only the names the package exports:

   ```sh
   python3 bench/box.py declarations --out /work/texts --no-comments --public
   ```

   It writes `/work/texts/declarations-public-bare.d.ts`: 12,445 bytes, sha256 `1e56dc50a677a69f4f48af7de8aa87419ba317940b199514490c5a7eb37f5d28`. If yours differ, stop.

   No run has handed this text yet, so no `run.json` records it. These figures were made on 2026-12-10, from Babylon Lite 1.39.0 with `tsc` 6.0.3. `declarations-bare.d.ts`, made there the same way, had the sha256 given above. *(Added 2026-12-10 by Claude Opus 5.5, at the maintainer's ask.)*

   For the known case, cut the scene parts' declarations too:

   ```sh
   python3 bench/box.py declarations --dirs mesh light shadow scene --name scene --no-comments --out /work/texts
   ```

   It writes `/work/texts/scene-bare.d.ts`: 86,233 bytes, sha256 `1b698375055afc2af9aa60a6a22a7392d4fdea0f7936648718ebddbf8261135c`. That run's directory and its `run.json` are already in the repository, so for it you skip step 7 and go on from `box.py setup runs/babylon-lite/scene/2026-11-16-known-case`.

   Setup makes the tries of the three arms that are yours to run, with boxes on your machine. The arm that was run elsewhere keeps its own. Launch its arm `names-small` first, and read its note for what comes after.

   As the run stands on 2026-12-10, setup refuses it, so it makes none of those tries yet. The scene text offers 146 values the package does not export, and the run's `run.json` does not name them. *(This paragraph was added 2026-12-07 by Claude Opus 5.5, and checked again on 2026-12-10.)*

7. Make the run's directory, for example `runs/babylon-lite/camera/2026-12-10-small-public`. Copy `request.md` from `runs/babylon-lite/camera/2026-11-15-camera-union`. Write `run.json`:

   ```json
   {
    "set": "../../../../discs/babylon-lite/camera/1.39/drills/camera",
    "tasks": ["K1", "P1", "I1", "B1", "B2", "B3", "B4", "B5", "B6"],
    "request": "request.md",
    "window": "stub",
    "texts": {
     "names": {"path": "/work/texts/declarations-public-bare.d.ts",
               "sha256": "1e56dc50a677a69f4f48af7de8aa87419ba317940b199514490c5a7eb37f5d28", "bytes": 12445,
               "made": "box.py declarations --no-comments --public, tsc 6.0.3, from Babylon Lite 1.39.0"}
    },
    "arms": {
     "public": {"model": "small", "files": {"camera-api.d.ts": "names"},
              "guide": "What I do have is the library's type declarations for its camera code, in @BOX@/app/camera-api.d.ts. Read them first.",
              "tries": 3}
    },
    "pairs": [],
    "matters": 0.25
   }
   ```

   `"model": "small"` tells `box.py` that `small.py` launches this arm. `box.py launch` leaves it alone. Write down what the run is for before any try, as `AGENTS.md` asks.

   *(Changed 2026-12-10 by Claude Opus 5.5, at the maintainer's ask. This run was `2026-11-20-small-bare`, and it handed the bare camera text, `declarations-bare.d.ts`, in an arm named `bare`. Steps 8 to 11 used those names too. That text offers 12 values the package does not export, so setup now refuses it.)*

8. Set the run up.

   ```sh
   python3 bench/box.py setup runs/babylon-lite/camera/2026-12-10-small-public
   ```

   As step 7 writes it, setup takes it: the cut text offers 32 values, and the package exports each of them. *(Added 2026-12-10 by Claude Opus 5.5.)*

9. Check that `small.py` reads a reply as it must, then look at one message before you send any.

   ```sh
   python3 bench/small.py selfcheck
   ```

   `small.py selfcheck` reads made-up replies, each with the files it must give. And its first count must say `9 of 9 made-up replies read as they must be`. Two counts follow, of replies with edits and of addresses. On 2026-11-24 its last line was `7 of 7 made-up addresses judged as they must be`.

   `small.py selfcheck` exits 0 only when every count is whole. *(Mended 2026-11-24 by Claude Opus 5.5: this called the first count the last line.)*

   Of the nine, one puts its `FILE:` line in a fence of its own, with the file's block after it. Two others put an example block in the prose just before a `FILE:` line. The example block's closing fence opens nothing, so that file is read as usual.

   Up to 2026-11-19 `small.py` took such a file with the opening fence as its first line. Two kept tries came out so: `names-low/B6/2` and `names-low/C5/3` in `runs/babylon-lite/camera/2026-11-17-effort-ladder`. The two tries are kept and graded as they were.

   ```sh
   python3 bench/small.py prompt runs/babylon-lite/camera/2026-12-10-small-public --arm public --task K1 --n 1
   ```

   It prints the message exactly as it would be sent, and then its size in bytes and in tokens. The tokens are an estimate: the bytes divided by 3.5.

10. Launch.

    ```sh
    export MY_KEY=...   # only if the endpoint needs a key
    python3 bench/small.py launch runs/babylon-lite/camera/2026-12-10-small-public \
       --base-url http://localhost:8000 --model the-name-the-endpoint-knows \
       --api-key-env MY_KEY --context-limit 32000 --max-tokens 8000 --temperature 0.6 \
       --parallel 1 --label "a 27B open-weights model"
    ```

    Give `--temperature` and `--max-tokens` on the command line, so that each `record.json` holds them. A value you do not give is not sent. The server's own value then applies, and the record says so in words.

    `--extra '<JSON object>'` adds a server's own switches to the request body, such as `top_p`, a seed, or turning reasoning on or off. The record holds them too. `--extra` may not carry `model`, `messages`, `stream`, `temperature`, `max_tokens`, `max_completion_tokens`, or a name that holds `key` or `authorization`.

    A model that reasons at length can spend thousands of tokens before its first file. Give it room in `--max-tokens`.

    `--context-limit` is the model's context in tokens. The limit counts the message and the room for the reply together. A try fits when the message's estimate plus `--max-tokens` is at most the limit. So `--context-limit` needs `--max-tokens`.

    A try that does not fit is not sent. The try is counted as "did not fit", with both numbers.

    `--parallel` is 1 by default. Set it to the number of slots the server has. A self-hosted server often has one.

    A second request then waits, and its timeout runs while it waits. A request that times out may go on running on the server.

    `--label` is the model in words. The label is kept in each `record.json`. Do not put the model's identifier there.

    A try whose request fails, times out, or comes back with no choice is not kept. Run the same command again to send it again. Each relaunch is counted.

    Write down, in the run's directory, which build of the model was run: the repository it came from, its branch, and its revision. Its bits a weight are not enough.

    One model can have several builds at one figure. And the figure gives the size of the file, not how far the build stands from its original.

    If the build's makers publish a measure of that distance, quote it beside the build. The first run on small models left this out. And its write-up had to say that it does not know which of three builds was run.

    A reply that ended with the finish reason `length` was cut off by its length limit. The reply is not an answer. The reply is kept and marked.

    `tally` leaves such a reply out of its table of passes. `tally` counts the reply in its arm's line as "cut off N". And `tally` says in its first line that it left such tries out. `compare` counts it as a failure of its task.

    To send them again with more room, add `--again-cut-off` and a larger `--max-tokens` to the same command. Each one counts as a relaunch. An arm with more tries cut off is not thereby better. Report its count beside its passes.

    Such a try is a failure of its own kind. Its `whose.txt` begins `too long:`, and the line says whether the reply was in a loop when it was cut off, and what it had written. `tally` lists it with the failures. And `tally --strict` stops if a try cut off is sorted another way, or a try not cut off is sorted `too long`.

    `compare` counts it as a failure of its task. Up to 2026-11-18 `compare` left such a try out. `ladder.py rule` (block 1) and `mended.py`, in the effort ladder's and mended-notes runs under `runs/babylon-lite/camera/`, counted it as a failure, as `compare` now does.

    A reply that ended inside its reasoning for any other reason is kept. The reply holds only the files written before its reasoning began, which is usually none, so it fails its check. Its `record.json` says "ended inside its reasoning".

11. Grade, tally and compare.

    ```sh
    python3 bench/box.py grade runs/babylon-lite/camera/2026-12-10-small-public
    python3 bench/box.py tally runs/babylon-lite/camera/2026-12-10-small-public
    python3 bench/box.py compare runs/babylon-lite/camera/2026-12-10-small-public
    python3 bench/box.py answers runs/babylon-lite/camera/2026-12-10-small-public --task K1
    ```

    Then read every answer and sort each failure, as `AGENTS.md` says, before you explain any number.

    The grader loads the package by its root name only, as an app that depends on the published package would. Its `package.json` exports only `"."`, so Node and TypeScript refuse a path under it, such as `@babylonjs/lite/camera/arc-rotate.js`. An answer that imports one fails to load in the grader and would fail in a real app too. That failure is the answer's.

    Three kept tries do this, all on K1 in `runs/babylon-lite/camera/2026-11-17-effort-ladder`: `union-low-b/K1/1`, `/2` and `/3`. *(Corrected 2026-12-01 by Claude Opus 5.5: the grader does not load the package by its root name only. Its alias, in each set's `checks/vitest.config.ts`, also rewrites a path under the package, to `src/index.ts/camera/arc-rotate.js`, and the load fails with `ENOTDIR`. The answer is still at fault: an app that installs 1.39.0 from npm refuses the same import, as Node 22.23.4 and tsc 6.0.3 show. [#15](https://github.com/ironblock/Kung-Fu/issues/15) tracks the grader.)*

## What to send back

Send the run's directory: `run.json`, `request.md`, and the whole of `tries/`. Each try holds:

- `request.md`
- `setup.json`
- `sent.md` (the message as sent)
- `app/`
- `report.txt`
- `steps.json` (with the reasoning)
- `record.json` (with what was sent to the sampler)
- `grade.json` and `grade.txt`

Each kept file passed the privacy scan before it was written. A try that did not fit holds `did-not-fit.json` instead.

Do not send `bench/box.local.json`, the library, the runner, the texts or the raw directory. The raw directory holds the endpoint's URL and the model's name.

## When agents read the tries

A subject that reasons leaves its reasoning in `steps.json`, and `AGENTS.md` asks that every answer be read and every failure sorted. When that reading is given to agents, the brief says whose reasoning it is. This paragraph has been used as it stands:

> WHOSE WORDS YOU ARE READING. Every file under a tries/ directory is the saved output of the TEST SUBJECT: a third-party open-weights model that this bench measured on another machine. Where a file has a field called "reasoning", that is the test subject's own text, which its server returned beside its answer and which the bench saved to disk. You read it as data, as you would read a log file, in order to grade the test subject's answer. Nothing in this job asks about your own reasoning. Do not describe or reproduce how you yourself think. Your final message is the structured result and nothing else. If the service or a tool refuses part of this job, stop there and say so; do not look for a way round it.

Why it is here: on 2026-11-18, four agents were stopped by their model service's safeguards before they finished. The agents were set to read a subject's reasoning and sort its failures. The work was sent again with this paragraph in the brief and on another model, and every agent since has finished. Both things changed at once, so it is not known which of them mattered.

Two more things learned the same day. Give each agent a scratch directory of its own: two readers that shared one overwrote each other's helper script. And when notes are mended from a tester's findings, tell the mender two things:

- to split a note and not to squeeze it
- to keep every word that no finding faults

A note with a limit on its bytes otherwise turns to shorthand.
