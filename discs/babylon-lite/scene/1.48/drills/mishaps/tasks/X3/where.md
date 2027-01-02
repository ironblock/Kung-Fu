# X3: a preview that few people open

**The behaviour.** `enabled = false` on a render task skips its draws. The task is still recorded when the scene is registered, and that compiles a pipeline for each mesh in it.

**The mistake.** The model fills the task, turns it off, and believes that a visitor who never opens the preview pays nothing (`plain.ts`). All its shaders are compiled at the start.

**Two more wrong answers.** In `hollow-late.ts` the task is made when the preview is first opened. A task that is added after the scene was registered is not recorded, so nothing is drawn, and nothing throws. In `hollow-stutter.ts` the meshes go into the empty task when it opens, and a frame waits while their shaders compile.

**What decides it**, in the package's `lib/`: `frame-graph/render-task-base.js`, `record` at line 92 does not read `enabled`, and `executePass` at line 288 does. `frame-graph/frame-graph-actions.js`, `addTaskAtStart`, lines 20 to 24, only puts the task in the list.

**comment: no.** At `enabled`: "When false the pass is skipped entirely — no attachment load, no MSAA resolve, no draws." The comment does not name compiling.

**Right answers.** The task is empty at the start. When it is first opened, `prepareShaderMaterialPipelineForTask` compiles in the background, and then the meshes go in (`reference.ts`). `other.ts` puts them in one by one, in the frames after `show()`.
