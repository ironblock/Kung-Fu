# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

The first element of every array literal that is the one and only argument of a call to the plain function `stockpile`, as in `stockpile([3, 5, 8])`, where the match is `3`. Match the element itself, whatever it is (a number, a string, a name, a call, an object, another array), not the array and not the call. Only the first element counts: in `stockpile([pending, pending])` match the first `pending` and not the second, and in `stockpile([[1, 2], [3]])` match `[1, 2]` and nothing inside it. Not counted: the elements of an array passed to `stockpile` together with another argument, as in `stockpile([1, 2], 3)` or `stockpile("later", [4, 5])`; `stockpile([])`, where there is no element; a method call such as `depot.stockpile([7, 8])`; a call to another function such as `stockpileAll([1, 2])`; an array that is not itself the argument, as in `stockpile(wrap([1, 2]))` or `stockpile({ items: [6, 7] })`; a call whose argument is a variable and not an array literal, such as `stockpile(spare)`; and arrays anywhere else.
