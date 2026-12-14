# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

Every array literal whose last element is the name `capstone` on its own, however many elements come before it, including none: `[capstone]`, `[1, capstone]` and `[capstone, capstone]` all count, and so does an array written over several lines with a comma after its last element. It counts wherever it appears: assigned to a variable, passed in a call, or nested in another array. Match the whole array, from `[` to `]`. Each array is judged by itself: in `[0, [capstone]]` and in `[[capstone], 1]` the inner `[capstone]` counts and the outer array does not. Not counted: an array where `capstone` is not the last element, such as `[capstone, 1]`; the empty array `[]`; an array whose last element only contains the word, such as `["capstone"]`, `[1, capstone.next]`, `[1, capstone()]`, `[1, ...capstone]` or `[1, capstones]`; an array ending in another name, such as `[other]`; the destructuring forms `const [lead, capstone] = row` and `function measure([lead, capstone]) {...}`, which are not array literals; and the string `"[1, capstone]"`.
