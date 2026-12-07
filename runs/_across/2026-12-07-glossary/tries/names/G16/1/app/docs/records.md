# What Shedkeeper stores

| Record | What it holds |
| --- | --- |
| Member | Name, card number, how to reach them, and any overdue charge that is unpaid. |
| Thing | Its tag, what it is, its shelf mark, and whether it needs a bond. |
| Kit | Its own tag, its shelf mark, and the tags of its parts. |
| Loan | The member, the tag, the day it opened, its due day, and the day it closed. |
| Hold | The member, the tag, and the day it was placed. |
| Bond | The loan, the amount, and whether it was given back. |
| Mend | The tag, what is wrong, who opened it, and the day it was closed. |
| Shift | The steward, the day, and the desk's opening and closing times. |

## Rules Shedkeeper keeps

- A thing has one open loan at most.
- A thing with an open mend cannot be lent.
- A hold is served only when the thing is in and has no open mend.
- An overdue charge grows by the day until the loan closes, up to a limit.
- A shelf mark belongs to one thing or one kit at a time.
