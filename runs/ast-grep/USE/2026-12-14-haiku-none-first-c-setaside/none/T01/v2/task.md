# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

The last parameter of every function declaration named `appraise` that has at least two parameters, wherever the function is declared (at top level or inside another function). Match the parameter itself, not the function, and match all of it: a default value (as in `weight = 1`), the dots of a rest parameter (`...others`) and the whole of a destructured parameter (`{ home, away }` or `[low, high]`) belong to the parameter. Not counted: a `appraise` declared with one parameter or with none, where a single destructured or rest parameter is still one parameter; a function with any other name, such as `appraiseAll`; a method named `appraise` in a class or in an object; the function expression `function appraise(points, bonus) {...}` assigned to `fallback`, which is not a declaration; the arrow function stored in a variable named `appraise`; and the parameters of any other function written inside a `appraise`, including an arrow function used as a default value.
