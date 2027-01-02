# X5: a photo booth for products

**The behaviour.** After `setShadowTaskCasterMeshes` is given a new list, the shadow map is not drawn again until the code for the new casters has loaded. That takes time outside the frames.

**The mistake.** The model draws a few more frames at once, in the belief that the shadow map is a frame or two behind (`plain.ts`). Or it moves the camera a little, in the belief that only that draws the map again (`hollow-nudge.ts`).

The product is in the picture and its shadow is not. Nothing throws.

**What decides it**, in the package's `lib/`: `frame-graph/shadow-task.js`, lines 40 and 82 to 89. A generator with a pending preparation is skipped.

**comment: yes, but not where the model looks.** `whenShadowGeneratorReady` and `isShadowGeneratorReady` say it in full: "Until they land the shadow map is not rendered". The comment at `setShadowTaskCasterMeshes` is "Register scene-owned shadow caster inputs for a generator."

**Right answers.** `reference.ts` awaits `whenShadowGeneratorReady` before the picture. `other.ts` draws frames, with pauses, until `isShadowGeneratorReady` is true. `whenSceneBuildsComplete` is for the product itself.
