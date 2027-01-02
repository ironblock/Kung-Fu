# X1: two crowds to compare

**The behaviour.** The first change of a thin-instance count makes the mesh's draws indirect, and they stay so.

**The mistake.** The model makes one crowd with `enableThinInstanceDynamicDrawCount` and one without it, and changes the count of both. It believes that the second is drawn directly. 

From the first change on, both are drawn indirectly. So a comparison of the two finds no difference, whatever the truth is. In real use, a model drew its conclusion from such a comparison.

**What decides it**, in the package's `lib/`: `mesh/thin-instance-gpu.js`, `syncThinInstanceForDraw`, lines 100 to 104. The function gives no indirect arguments only while the count is the one that it first saw.

**comment: yes.** At `setThinInstanceCount` in `index.d.ts`: "Count changes promote cached direct draws to stable indirect arguments". The comment at `enableThinInstanceDynamicDrawCount` says it less directly: "before its count changes".

**Right answers.** The count of the direct crowd stays at everybody. In `reference.ts`, whoever is away has no size. In `other.ts`, they stand far away.
