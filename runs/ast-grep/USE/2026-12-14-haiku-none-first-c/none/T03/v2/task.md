# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

Every call to the plain function `convey` whose first argument is the name `satchel` on its own. What follows that first argument does not matter, and nothing has to follow it: `convey(satchel)`, `convey(satchel, 1)` and `convey(satchel, satchel)` all count. Match the call itself, from `convey` to its closing parenthesis, not the statement around it. Not counted: a call where `satchel` is not the first argument, such as `convey(1, satchel)`; `convey()` with no argument; a method call such as `depot.convey(satchel)`; a call whose first argument only contains the word, such as `convey("satchel")`, `convey(satchel.id)`, `convey(satchels)` or `convey(wrap(satchel), 1)`; a call to another function such as `conveyAll(satchel)`; and the declaration `function convey(satchel, mode) {...}`, which is not a call.
