# Security

To report a security problem in Kung Fu, please do not open a public issue. Report it in private, through [GitHub's form for a vulnerability](https://github.com/ironblock/Kung-Fu/security/advisories/new). The form needs a GitHub account. Only the maintainer can read a report sent there.

## What counts

Kung Fu holds scripts that set up, run and grade tests of models, and the records of those bouts. A security problem is any of the following:

- a script that deletes or changes files it was not given, when it is run as its docs say.
- a file that holds a secret, such as a key or a token.
- a record that holds private text that should not be public.

## What the bench runs

The bench runs code that a student model wrote. For a task with referees, `bench/box.py grade` runs the task's referees against the attempt's code with `npx vitest`. It runs them on the grader's machine, with no sandbox and with the grader's environment. Run the bench only on a machine, and as a user, where running such code is acceptable.

Grading an attempt runs its committed code, and reads the files that its committed files name, which may lie outside the attempt. So grade only the attempts whose files you trust, as you trust code that you run. *(Added 2026-12-11 by Claude Opus 5.5.)*

That the bench runs such code is how it works, and not a security problem to report.

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5. This page now says bout, student, referee and attempt where it said run, subject, check and try. Code, paths, flags, links and quotations keep the old words.)*
