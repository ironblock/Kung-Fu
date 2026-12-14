# Task

Write one `ast-grep` command. The code to search is under `src/`. Every file there is JavaScript, and every file counts.

Rules for the answer:

- One line in `answer.txt`, in the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.
- A single command, with `src` as the path to search. No pipes, no other programs, no rule files, nothing that rewrites code.
- It will be run with ast-grep 0.51.2, from the directory that contains `src`.
- It is graded on what it matches. It must match every piece of code the task describes, once each, and nothing else.

The task:

Every array literal whose last element is the name `endcap` on its own, however many elements come before it, including none: `[endcap]`, `[1, endcap]` and `[endcap, endcap]` all count, and so does an array written over several lines with a comma after its last element. It counts wherever it appears: assigned to a variable, passed in a call, or nested in another array. Match the whole array, from `[` to `]`. Each array is judged by itself: in `[0, [endcap]]` and in `[[endcap], 1]` the inner `[endcap]` counts and the outer array does not. Not counted: an array where `endcap` is not the last element, such as `[endcap, 1]`; the empty array `[]`; an array whose last element only contains the word, such as `["endcap"]`, `[1, endcap.next]`, `[1, endcap()]`, `[1, ...endcap]` or `[1, endcaps]`; an array ending in another name, such as `[other]`; the destructuring forms `const [lead, endcap] = row` and `function measure([lead, endcap]) {...}`, which are not array literals; and the string `"[1, endcap]"`.
