# X2: security monitors

**The behaviour.** `setShaderTexture` copies the texture's view at that moment. A texture as large as the canvas gets a new view at each resize. The material keeps the old one until `setShaderTexture` is called again.

**The mistake.** The model hands the texture to each material once. The comment says that the texture's facade follows a resize, so the model believes that the materials follow too (`plain.ts`).

Each screen then shows the last picture from before the resize, and nothing throws. A second form hands it over again, but a moment after the resize (`hollow-later.ts`). The first frame after a resize is then wrong.

**What decides it**, in the package's `lib/`: `material/shader/shader-material.js`, `setShaderTexture`, lines 223 to 240, which keeps `texture.view` in the slot. `texture/rtt-surface.js`, `installSurfaceResizeSync`, line 24 on, changes the facade in place.

**comment: in part.** `createSurfaceRenderTargetTexture` says "whose sampled facades follow resize replacements", which suggests the wrong answer. `onRenderTargetTextureResize` says that its callback comes "after a surface-sized render-target texture replaces its GPU attachments". Neither says that a material keeps the old view.

**Right answers.** Each screen is given the texture again. `reference.ts` does it in the callback of `onRenderTargetTextureResize`, and `other.ts` before each frame.
