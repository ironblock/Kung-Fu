I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These notes say how the library's camera code behaves. They were written from the source code of this exact release, and each was checked against it. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

1. attachControl without a scene moves nothing on drags or wheel: they only add to the camera's inertial offset fields (inertialAlphaOffset, ...), applied by the scene._beforeRender hook that any attachControl given a scene for that camera pushes. A two-finger pinch still writes radius at once.
2. attachControl's two-finger touch pinch (touchstart/touchmove events) sets radius to start radius * start distance / current distance, at least 0.01 (an upperRadiusLimit below that still wins), at once: before any frame runs and with no inertial offset.

One page of the app shows a static preview. It makes its camera with `createArcRotateCamera` and calls `attachControl(camera, canvas)` with no scene, because nothing on that page runs a render loop.

Before QA tries that page on a laptop and on a tablet, I want to tell them what to expect. On that page, which of these change the camera's `alpha`, `beta` or `radius`?

1. dragging with the mouse
2. turning the mouse wheel
3. a two-finger pinch

Please write the answer to `notes/preview-controls.json` in the app, in this shape, with `true` where the input changes the camera and `false` where it does not:

```json
{ "drag": true or false, "wheel": true or false, "pinch": true or false }
```

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
