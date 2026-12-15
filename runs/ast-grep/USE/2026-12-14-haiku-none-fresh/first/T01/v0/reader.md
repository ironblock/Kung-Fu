# Reader notes: first/T01/v0

## What is asked
One ast-grep command, written as a single line in answer.txt. It must use the form `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`, with `src` as the path. The command must match the last parameter of every function declaration named `tally` that has two or more parameters, whether the declaration is at top level or nested. The match has to cover the whole parameter, including any default value, rest dots, or destructuring pattern. Methods, function expressions, arrow functions, other names, and functions nested inside a `tally` are all excluded.

## What is missing or unclear
- Generator declarations (`function* tally(a, b)`) and `async function tally` are not mentioned. Async declarations are the same node kind as ordinary ones, but generators are a separate kind. It is unclear whether they count as "function declarations".
- Comments inside the parameter list (for example a trailing comment after the last parameter) are not covered. They could change which node is "last".
- "Once each" is stated, but the task does not say how the output is read (text vs JSON). This probably doesn't matter.
- The request says to "write the command from the task alone", and task.md agrees with this. I found nothing contradictory between the request and task.md.
- Without a way to run ast-grep 0.51.2, I cannot check rule syntax details such as nthChild counting and the inline YAML parsing.
