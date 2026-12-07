# Shedkeeper

Shedkeeper is the software of the Marrow Lane tool library. People join the library and take tools home for a time. Shedkeeper keeps track of what is out, who has it, and what must happen next.

## How the library works

A person who joins becomes a member. Each member has a card and a record in Shedkeeper.

Every drill, ladder and saw the library owns carries a tag. The tag is how Shedkeeper knows one drill from another. Some things go out together: the tiling kit is a cutter, a trowel and a level, and it is lent as one. A kit has a tag of its own.

When a member takes something home, Shedkeeper opens a loan. A loan has a due day. Most loans run for a week. If the thing is back after its due day, Shedkeeper adds an overdue charge to the member's record.

A costly thing needs a bond. The member pays the bond when the loan opens, and gets it back when the thing is returned whole.

If a thing is out, another member can place a hold on it. Holds are served in the order they were placed. When the thing comes back, Shedkeeper tells the first member with a hold.

## Who does what

A steward is on shift whenever the library is open. Stewards work at the desk. They open and close loans, take bonds, and look each returned thing over.

When a thing comes back broken, the steward opens a mend. A thing with an open mend cannot go out, and holds on it wait.

## More

- `docs/desk.md`: a shift at the desk, step by step.
- `docs/records.md`: what Shedkeeper stores.
- `log/`: the log. One entry for each thing worth telling the next shift.
