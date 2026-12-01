"""The versions of the programs the bench runs, named in one place.

AST_GREP is the version of ast-grep the bench is checked with today. `holds.py` refuses
any other, because the outline it hands a reader is that version's own print. `setup.py`
tells a subject the version of the binary it is handed, whatever that is, and says on its
standard error when that is not AST_GREP. The task sets and studies of 2026-11-11 to
2026-11-13 were written and run with 0.51.1; their READMEs say so, and are not changed.

Added 2026-12-01, for ironblock/Kung-Fu#9.
"""
import subprocess
import sys

AST_GREP = "0.51.2"


def ast_grep_version(binary):
    """The version `binary --version` prints, as "0.51.2". Exits, naming what it printed, if that is not
    "ast-grep" and a version."""
    said = subprocess.run([binary, "--version"], capture_output=True, text=True, check=False).stdout.strip()
    words = said.split()
    if len(words) != 2 or words[0] != "ast-grep":
        sys.exit(f"{binary}: `--version` printed `{said}`, not `ast-grep` and a version")
    return words[1]
