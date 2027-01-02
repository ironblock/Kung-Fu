I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

These notes say how the library behaves. Each was checked against this exact release. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

- `onBeforeRender` puts the callback first, so the newest callback runs first.
- `removeThinInstance` moves the last instance's matrix into the removed slot. It does not move the colors.
- `rotation` is a live view of `rotationQuaternion`. A write to `rotation.y` changes the quaternion, and a write to the quaternion changes what `rotation` reads.
- `enabled = false` on a render task stops its draws only. When the scene is registered, it still compiles a pipeline for each mesh that the task holds. `prepareShaderMaterialPipelineForTask` compiles one in the background, before the mesh is added to the task.
- `setThinInstances` keeps the array that it is given, and does not copy it.
- `createBox`, `createSphere` and the other shape functions take no name. `mesh.name` is the shape's, and `material` is null.
- `removeFromScene` also removes everything in `entity.children`, and sets `parent` to null on each removed node. The `children` arrays do not change.
- The first change of a thin-instance count makes the mesh's draws indirect, and they stay indirect. This happens without `enableThinInstanceDynamicDrawCount` too. While the count stays the same, the draws stay direct.
- A plain write to `mesh.visible` is not seen while the recorded draws are still good, so the mesh is still drawn. `setMeshVisible` makes the library record them again.
- `createCsmDirectionalShadowGenerator` makes at most 4 cascades, and gives no error when it is asked for more.
- `setThinInstanceColor` throws until `setThinInstanceColors` has given a colors array.
- `cloneTransformNode` adds its copy to no scene. The copy's name ends with `_clone`.
- `setShaderTexture` keeps the texture's view of that moment. A texture of `createSurfaceRenderTargetTexture` gets a new view at each resize, and a material keeps the old one until `setShaderTexture` is called again. `onRenderTargetTextureResize` calls back when the view is new.
- `addToScene` with a camera makes it `scene.camera`. `removeFromScene` of the active camera sets `scene.camera` to null.
- `addToScene` goes through `entity.children`, adds each child, and makes the holder its parent.
- `addToScene` accepts a mesh whose material is null. The mesh is in `scene.meshes`, and is drawn once it gets a material.
- After `setShadowTaskCasterMeshes` is given a new list, the shadow map is not drawn until the code for the new casters has loaded, however many frames are drawn. `whenShadowGeneratorReady` waits for that.
- `node.parent = p` keeps the local transform and does not add the node to `p.children`. `setParent(node, p)` adds it, and keeps its place in the world.
- `registerScene` puts no shadow task in the scene's frame graph. `registerSceneWithShadowSupport` puts one there, and that task draws the shadow maps.
- `worldMatrix` is right at the next read after a write to position, rotation, scaling or parent. No frame is needed.

# The closed preview slows the page's start

`src/preview.ts` draws some `parts` into a small texture while its preview is open. Few visitors open it. But each visitor pays for it: the page compiles the shaders of the parts while it loads.

Please optimize `src/preview.ts`. A visitor who never opens the preview must pay for no compiling. When somebody opens it, no frame of the page may wait for a compile. Once the promise of `show()` has resolved, the next frame draws all the parts.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
