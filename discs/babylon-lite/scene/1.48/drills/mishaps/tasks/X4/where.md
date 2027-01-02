# X4: what each thing costs

**The behaviour.** A write to `mesh.visible` is not seen while the recorded draws are still good. `setMeshVisible` makes the library record them again.

**The mistake.** The model writes `mesh.visible = false` and measures (`plain.ts`). The thing is still drawn, so it seems to cost nothing.

A second form takes the thing out with `removeFromScene` and puts it back (`hollow-remove.ts`). `removeFromScene` frees the mesh, so `addToScene` then throws.

**What decides it**, in the package's `lib/`: `frame-graph/render-task-base.js`, `drawTaskOpaque`, lines 313 to 333, which plays the recorded draws until the count of visibility changes moves.

**comment: yes.** At `visible`, which the types make read-only: "change it with `setMeshVisible(node, visible)`". So a student that checks its types is told. This test may be easy for a student that can search.

**Right answer.** `setMeshVisible(mesh, false)`, a measurement, and `setMeshVisible(mesh, true)`.
