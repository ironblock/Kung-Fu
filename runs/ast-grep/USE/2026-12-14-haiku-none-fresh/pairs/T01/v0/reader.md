# Reader notes: pairs/T01/v0

## What is asked
One line in answer.txt, in the form `ast-grep outline ... src`. The command must list every `import` statement whose module path does not start with a dot, meaning bare package imports and Node built-ins such as `yaml` or `node:fs`. Statements that begin with `export` (re-exports like `export ... from 'x'`) must not be listed.

## What is missing or unclear
- Neither the request nor task.md documents the `outline` subcommand. It is not said whether it has a kind filter for imports, or any way to filter by import source path. Without a path filter, relative imports cannot be excluded. The task also gives no hint about which flag does this.
- Side-effect imports (`import 'pkg';`), dynamic `import()` calls and `require(...)` are not mentioned. Presumably only static import statements count, but this is not stated.
- It is unclear whether a path like `/abs/path` (starting with a slash) counts as "does not start with a dot".
- The request says to write the command "from the task alone". With no reference for `outline`, the answer's flags are a guess.
- I found no direct contradiction between the request and task.md.
