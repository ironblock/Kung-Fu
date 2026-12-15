# The set `kihon-outline`: three search tasks in JavaScript and TypeScript

*Written 2026-12-15 by Claude Opus 5.5, from the note `discs/ast-grep/USE/0.51/drills/kihon/WRITER.md`.*

The note asked for four katas. This set keeps three of them, T01, T02 and T03. It drops the fourth, about top-level `let` declarations, because no `ast-grep outline` command can pass it. The section "The dropped kata" says why.

The code is four files under `marked/src`, 225 lines in all, about a drawing board. Two files are TypeScript, `shapes.ts` and `palette.ts`. Two files are JavaScript, `render.js` and `index.js`. The build passes for all four variants:

```
python3 bench/build.py "$(which ast-grep)" --set kihon-outline
```

The variants rename `Shape`, `ShapeStyle`, `ShapeHandler`, `ShapeKind`, `ShapeBox` and `ShapeOf`. T01 expects 11 matches, T02 expects 7, and T03 expects 4.

In this record, "the first guess" is the command that I think a first user of the tool writes first. The first guess is a judgement. "Passes" means that the grader of the bench gives the command a pass. I tried each command on variants 0 and 1.

## What the tool lists, and where a match starts and ends

With no flag, and with a directory as its path, `ast-grep outline` lists the exported top-level items of each file. A flag `--items all` or `--items structure` lists the items that are not exported too.

For an exported item, the item covers the whole `export` statement. For a declaration with no `export`, the item covers the declaration. For a top-level `const` or `let` with no `export`, the item covers only the declarator, such as `mixes = 0`, and not the word `let`.

The tool names a type alias `struct`, not `type`. `--type type` is an error: "Unknown outline symbol type `type`".

## T01. Top-level `export` statements

**What I found on my own code.** I ran `ast-grep outline src` on a scratch file of each language.

- `export default class Main {}` is listed, as a class. The item is the whole statement.
- `export default function () {}`, `export default 42;` and `export default z;` are not listed.
- `export { local, notExported as ne };` is listed once, as a `module` named `exports`. The item is the whole statement.
- `export * from "./b.js";`, `export * as ns from "./b.js";` and `export { q as qq } from "./b.js";` are each listed once, as a `module` named by the path.
- A declaration with no `export` is not listed, even when an `export { ... }` list names it.
- An `import` statement is not listed.
- An `export` inside a namespace that has no `export` is not listed.

These exported declarations are not listed either: `export var V1 = 3;`, `export function* f3() {}`, `export const K2 = 1, K3 = 2;`, `export abstract class A {}`, `export declare const D: number;` and `export = foo;`. The code of the set holds none of them, and the wording names none of them.

**What it expects.** The kata expects 11 statements:

- In `render.js`: `export function draw`, `export class Canvas`, `export const SCALE` and `export default class Renderer`.
- In `index.js`: `export { paint, Canvas };`, `export * from "./render.js";` and `export { SCALE as scale } from "./render.js";`.
- In `shapes.ts`: `export interface Shape`, `export type Size` and `export enum ShapeKind`.
- In `palette.ts`: `export let zoom: number = 1;`.

The code also holds cases that the kata does not count:

- declarations with no `export`, in each file. One of them, `function paint`, is exported by a list.
- `export default app;`.
- `import` statements.
- `export interface Cell`, `export type Span`, `export enum Snap`, `export const step` and `export function snap`, all inside `namespace Grid`.

**The first guess.** `ast-grep outline src`. This command passes, and it is the reference. A user who adds `--items all` lists 35 more items: every top-level item that is not exported.

**The reference.** `ast-grep outline src`.

**Other commands that pass.** These commands pass:

- `ast-grep outline --items exports src`.
- `ast-grep run --kind 'program > export_statement:not(:has(> identifier))' src`. This command uses a kind of node in a selector, with `>` for a child and `:not(:has(...))`. The selector leaves out `export default app;`, whose `export` statement has the name `app` as a child.

`ast-grep run --kind 'program > export_statement' src` lists `export default app;` too. A rule of `ast-grep scan` covers one language. Two rules in one `--inline-rules` need `---` on its own line, and an answer is one line. A rule for TypeScript alone misses the 7 statements in the JavaScript files.

**Cases that the wording does not settle and the code does not hold.** These cases are not settled:

- `export default function () {}` with no name, and `export default` with an expression that is not a name.
- `export var`, a generator, and a `const` or a `let` with two variables.

The reference lists none of these cases. The wording counts "a declaration", so it counts some of them.

## T02. Top-level interfaces and type aliases

**What it expects.** The kata expects 7 declarations in the TypeScript files:

- The interfaces `Shape` (exported), `ShapeStyle` and `Swatch`.
- The type aliases `Size` (exported), `Point`, `ShapeHandler` and `ToneName`.

The code also holds cases that the kata does not count:

- `interface Cell` and `type Span` inside `namespace Grid`.
- `interface Draft` and `type Corner` inside `function ShapeOf`.
- The class `ShapeBox`, the enum `ShapeKind` and the function `ShapeOf`, whose names begin with `Shape`.
- Uses of the types, such as `const style: ShapeStyle = ...`.

**The first guess.** I think that a first user writes `ast-grep outline --type interface src`. This command lists only the exported `Shape` and the nested `export interface Cell`.

A user who knows the name `struct` writes `ast-grep outline --items all --type interface,struct src`. That command lists the 7 declarations and also `Draft`, `Corner`, `Cell` and `Span`.

When `--type` is given, the tool lists declarations that are not at the top level. Without `--type`, the tool does not list them. The help says that `--type` keeps "only top-level items".

I think that when the outer item does not have the type, the tool lists the inner items in its place. I did not confirm this.

**The reference.** `ast-grep outline --items all --match '^(export )?(interface|type) ' src`.

The reference needs `--items all`, so that the declarations that are not exported are listed. The reference needs `--match`, because `--type` lists the nested declarations. The regular expression is matched against the first line of each item.

For a top-level item, that line begins with the item itself. Without `--type`, the tool does not look at nested items. So the reference lists the 7 declarations and nothing else.

**Other commands that pass.** These commands pass:

- `ast-grep outline --items structure --match '^(export )?(interface|type) ' src`.
- `ast-grep outline --items all --match 'interface |type ' src`.
- `ast-grep scan` with a rule for TypeScript: `{any: [{kind: interface_declaration}, {kind: type_alias_declaration}, {kind: export_statement, has: {any: [{kind: interface_declaration}, {kind: type_alias_declaration}]}}], inside: {kind: program}}`. This rule uses kinds of node, `any`, `has` and `inside`.

Adding `--type interface,struct` to the reference makes it fail: the nested declarations come back.

**Cases that the wording does not settle and the code does not hold.** `export default interface`, which the tool lists. A `declare` interface. An interface in a `.d.ts` file.

## T03. Top-level enums

**What it expects.** The kata expects 4 enums in the TypeScript files: `ShapeKind` (exported), `Layer`, `Tone`, and the `const enum` `Blend`. The tool lists a `const enum` as an enum, and its item begins at `const`. So the wording counts it.

The code also holds cases that the kata does not count:

- `export enum Snap`, inside `namespace Grid`.
- Uses of an enum, such as `ShapeKind.Box`.
- Interfaces, type aliases, classes and objects.

**The first guess.** I think that a first user writes `ast-grep outline --type enum src`. This command lists the exported `ShapeKind` and the nested `Snap`, and it misses the other 3. `ast-grep outline --items all --type enum src` lists the 4 enums and `Snap`.

**The reference.** `ast-grep outline --items all --match '^(export )?(const )?enum ' src`. The reference needs `--match` for the same reason as T02: `--type enum` lists `Snap`.

**Other commands that pass.** These commands pass:

- `ast-grep outline --items all --match 'enum ' src` and `ast-grep outline --items all --match enum src`.
- `ast-grep scan` with a rule for TypeScript: `{any: [{kind: enum_declaration}, {kind: export_statement, has: {kind: enum_declaration}}], inside: {kind: program}}`.

`ast-grep run --kind enum_declaration src` lists `Snap`. It also lists `ShapeKind` without its `export`, which is not the expected item.

**Cases that the wording does not settle and the code does not hold.** `declare enum`. On my own code the tool lists `declare enum Amb { X }` with its item from `enum`, not from `declare`.

## The dropped kata: top-level `let` declarations

The note asked for this kata: every top-level `let` declaration of a TypeScript file, exported or not, with a type written or not. A `const` declaration of any shape is not counted.

**How the tool lists each shape.** I ran `ast-grep outline --json=stream` on a scratch file with the eight shapes below. With `--items all` and no `--type`, the tool gives each shape this symbol type:

| Shape | Symbol type | The item covers | Listed by `--type variable` | Listed by `--type constant` |
|---|---|---|---|---|
| `let a = 1;` | variable | `a = 1` | yes | no |
| `let b: number = 2;` | constant | `b: number = 2` | yes | yes |
| `const c = 3;` | constant | `c = 3` | no | yes |
| `const d: number = 4;` | constant | `d: number = 4` | yes | yes |
| `export let e = 5;` | variable | the whole statement | yes | no |
| `export let f: number = 6;` | variable | the whole statement | yes | no |
| `export const g = 7;` | constant | the whole statement | no | yes |
| `export const h: number = 8;` | constant | the whole statement | no | yes |

`--items structure` gives the same lists. More shapes:

- `let n2: number;`, with a type and no value, is a variable.
- `let lastMix: Swatch | undefined;` is a variable.
- A `let` or a `const` whose value is an arrow function is a function.

**What stops the kata.**

- `--type variable` lists `const d: number = 4;`, a `const` with a type and no `export`. So any command with `--type variable` lists a `const`.
- With no `--type`, the tool calls `let b: number = 2;` a constant. So no symbol type separates it from the `const` statements.
- `--match` cannot tell them apart. For a declaration with no `export`, the text that `--match` sees begins at the name, not at `let` or `const`. `--match let` lists only the exported `let` statements. A regular expression of `--match` cannot say "not".
- Only a `--match` that lists the names of the expected items, one by one, would pass. That command reads the answer off the code, so I do not count it.
- For a `let` with no `export`, the item covers only the declarator. The kata asks for the whole declaration, and the tool does not list that.

**The commands that show it**, on the code of this set:

- `ast-grep outline --items all --type variable src` lists `frames` in `render.js`, and `FALLBACK` and `handlers`, which are `const` declarations with a type.
- `ast-grep outline --items all --type variable --lang ts src` lists `FALLBACK` and `handlers` too.
- `ast-grep outline --items all --type variable,constant --match let src` and `ast-grep outline --items all --match let src` list only `export let zoom`.
- `ast-grep outline --items all --lang ts src` lists `let selected: Shape | null = null;` as a constant.

## The three checks

1. **No wording names a subcommand, a flag, a rule key or a kind of node.** The wordings say export statement, declaration, interface, type alias and enum. Each of these terms is a word of the language.
2. **Each wording has one reading.** T01 names each case that I found for `export default`, for lists of names, for exports from another file, and for declarations with no `export`. Another reader has not yet read the wordings.
3. **A first user's first command fails.** The first guess fails for T02 and T03. The first guess passes for T01, which is kept.

## What I opened and ran

The record of the set `kihon` lists every file of this repository that I opened. That list covers both sets.

In short, I opened the two `WRITER.md` files and `AGENTS.md`, which my session gave me. I also opened the `set.json`, the `tasks.md` and two code files of the set `first`. I opened the five files of the bench that the note names. I opened nothing else in this repository.

I learned what I know of `ast-grep outline` from `ast-grep outline --help`, and from runs of ast-grep 0.51.2 on code of my own under `/tmp`. I did not use the web.

## What I am not sure of

- The first guesses are my judgement.
- I do not know why `--type` lists nested declarations. My guess is in the section on T02. A later release may change this, and then the plain `--type` commands may pass.
- The reference answers of T02 and T03 depend on the text that `--match` sees. For a top-level item, I saw that this text begins at the item, at `export`, `interface`, `type`, `const` or `enum`. I did not test a declaration with a comment or a decorator before it.
- The wording of T01 has the most cases. It names only the cases that the code holds. A reader may still ask about the cases under "Cases that the wording does not settle".

## Which techniques each kata needs

*(Added 2026-12-15 by Claude Opus 5.5, for [#50](https://github.com/ironblock/Kung-Fu/issues/50).)*

`needs.toml` in this folder holds the same list. `bench/needs.py check` holds both to the reference answers. A technique whose action shows in the answer, such as a flag or a rule key, must be listed. Which katas count for a technique is settled in [#62](https://github.com/ironblock/Kung-Fu/issues/62), not here.

| Kata | Needs |
| --- | --- |
| T01 | `outline`, `outline-typescript` |
| T02 | `outline`, `outline-items`, `outline-match`, `outline-typescript` |
| T03 | `outline`, `outline-items`, `outline-match`, `outline-typescript` |

Three needs are by judgement. Each answer runs on TypeScript files, and `outline-typescript` is about that kind of argument. T02 and T03 also turn on a fact of that technique: in TypeScript, `--type` also lists a declaration inside a function or a namespace. So their answers use `--match` and not `--type`.

No kata of this set needs `outline-files`, and none can today. The grader runs an answer only when it searches `src`, and `outline-files` is about a command given one file.

**Other passing answers.** The section of each kata above lists the ones that the writer found.

## Changed after the review

*(Added 2026-12-15 by Claude Opus 5.5, after the review on [PR 68](https://github.com/ironblock/Kung-Fu/pull/68). The writer did not make this change, and no bout had run this set.)*

The `form` line named `ast-grep outline ... src`, and so told the student that `outline` exists. The `form` and `graded` lines in `set.json` now name no subcommand. The student must know `outline`, or find another way.

Each kata can also be passed with `run` or `scan`, as the section of each kata above says. So a pass does not show that the student knows `outline`.

The sentence of `outline-typescript` about `--type` was written with T02 and T03 in view. So a score of that text on those katas is not held out. See "Held out, and not" in the README of `kihon`.
