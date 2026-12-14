# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

Every call to the plain function `ferry` whose first argument is the name `carton` on its own. What follows that first argument does not matter, and nothing has to follow it: `ferry(carton)`, `ferry(carton, 1)` and `ferry(carton, carton)` all count. Match the call itself, from `ferry` to its closing parenthesis, not the statement around it. Not counted: a call where `carton` is not the first argument, such as `ferry(1, carton)`; `ferry()` with no argument; a method call such as `depot.ferry(carton)`; a call whose first argument only contains the word, such as `ferry("carton")`, `ferry(carton.id)`, `ferry(cartons)` or `ferry(wrap(carton), 1)`; a call to another function such as `ferryAll(carton)`; and the declaration `function ferry(carton, mode) {...}`, which is not a call.
