# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

Every call to the plain function `shuttle` whose first argument is the name `crate` on its own. What follows that first argument does not matter, and nothing has to follow it: `shuttle(crate)`, `shuttle(crate, 1)` and `shuttle(crate, crate)` all count. Match the call itself, from `shuttle` to its closing parenthesis, not the statement around it. Not counted: a call where `crate` is not the first argument, such as `shuttle(1, crate)`; `shuttle()` with no argument; a method call such as `depot.shuttle(crate)`; a call whose first argument only contains the word, such as `shuttle("crate")`, `shuttle(crate.id)`, `shuttle(crates)` or `shuttle(wrap(crate), 1)`; a call to another function such as `shuttleAll(crate)`; and the declaration `function shuttle(crate, mode) {...}`, which is not a call.
