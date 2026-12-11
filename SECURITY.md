# Security

To report a security problem in Kung Fu, please do not open a public issue. Report it in private, through [GitHub's form for a vulnerability](https://github.com/ironblock/Kung-Fu/security/advisories/new). The form needs a GitHub account. Only the maintainer can read a report sent there.

## What counts

Kung Fu holds scripts that set up, run and grade tests of models, and the records of those runs. A security problem is any of the following:

- a script that deletes or changes files it was not given, when it is run as its docs say.
- a file that holds a secret, such as a key or a token.
- a record that holds private text that should not be public.

## What the bench runs

The bench runs code that a subject model wrote. `bench/box.py grade` runs each try's tests with `npx vitest`, on the grader's machine, with no sandbox and with the grader's environment. Run the bench only on a machine, and as a user, where running such code is acceptable.

That the bench runs such code is how it works, and not a security problem to report. A way for a try to reach past what its grading step gives it may be one.
