# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

Every `return` statement that returns just one name on its own, such as `return total;`. It counts with or without a semicolon at the end. Match the `return` statement only, from `return` to its semicolon when it has one, even when it follows an `if` on the same line. Not counted: a `return;` with no value; a `return` of anything more than a bare name, such as `return total + 1;`, `return compute(total);`, `return "total";`, `return this.total;`, `return found.value;`, `return items[0];`, `return [total];`, `return { total };` or `return -total;`; a `return` of `this`, `null` or `true`; and an arrow function that gives back a name without the word `return`, such as `(total) => total`.
