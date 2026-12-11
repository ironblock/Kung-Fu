# Security

To report a security problem in Kung Fu, please do not open a public issue. Report it in private, through [GitHub's form for a vulnerability](https://github.com/ironblock/Kung-Fu/security/advisories/new). Only the maintainer can read a report sent there.

## What counts

Kung Fu holds scripts that set up, run and grade tests of models, and the records of those runs. A security problem is any of the following:

- a script that does harm when it is run as `AGENTS.md` says. One case is a script that writes outside its own directory, or outside the directory it is given.
- a record or a file that holds a secret, such as a key or a token.
- a record that holds private text that should not be public.

A subject model may write code that is wrong or unsafe. When that code stays in its run's records and is not run outside the bench, it is a result, not a security problem.
