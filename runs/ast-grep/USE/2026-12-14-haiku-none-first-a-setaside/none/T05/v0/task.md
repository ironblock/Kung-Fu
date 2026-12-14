# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

Every `let` statement that declares exactly one variable and gives it a value, such as `let count = 0;`. It counts with or without a semicolon at the end, at top level or inside a function, and whatever the value is, even a whole arrow function, a call with several arguments, or a value written on the next line. Match the whole statement, including its semicolon when it has one. Not counted: a `let` that gives no value, such as `let pending;`; a `let` that declares two variables, whether both get a value (`let first = 1, second = 2;`), only one does (`let spare, used = 3;`) or neither does (`let low, high;`); `const` and `var` statements; and the string `"let mode = 1"`.
