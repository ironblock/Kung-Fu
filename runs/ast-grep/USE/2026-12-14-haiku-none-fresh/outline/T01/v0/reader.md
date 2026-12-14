# Reader notes: outline/T01/v0

## What is asked
One line in answer.txt, in the form `ast-grep outline ... src`. The command must list every top-level class declaration: plain, `export`, and `export default`, with or without `extends`. It must not list class expressions assigned to variables, classes declared inside functions, or non-class items whose names happen to contain "class" (`classify`, `className`).

## What is missing or unclear
- Neither the request nor task.md documents the `outline` subcommand. Its flags are not given: how to filter by item kind, what the kind names are (for example `class`), and whether exported items are listed as classes or as exports. I do not know these from memory with confidence. That makes the answer a guess at the flag syntax.
- The task says the grader counts "top-level items", but it does not define how an `export default class` is represented in outline output, or whether it counts as a class item.
- The request says to write the command "from the task alone". With no reference for `outline`, the task alone is not enough to be sure of the syntax.
- I found no direct contradiction between the request and task.md.
