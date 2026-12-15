A. The task asks for one `ast-grep outline` command, run on `src`, that lists each top-level, non-exported `const` whose value is not directly an arrow function, while still listing consts that only contain an arrow function somewhere inside.

B. guess

I could not run ast-grep or check its `outline` syntax, so the command in `/private/tmp/bench-work/ast-grep/outline/2026-12-14-haiku-none-pairs-c-setaside/none/T08/v0/answer.txt` is unverified. It has two known problems. It repeats the `not` key, which YAML parsers may reject or merge incorrectly. Its `has` check also looks for any arrow function nested anywhere, not only a direct declarator value, so it may exclude consts the task says to keep.
