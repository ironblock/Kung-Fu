I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "what moves the orbit camera"
run = "grep -nE 'inertial(Alpha|Radius)Offset -=|_beforeRender.push|radius = pinch' node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js"
shows = "where a drag, the wheel and a pinch write, and when the per-frame step is added"

[[row]]
name = "the call for controls"
run = "grep -nE 'declare function (attachControl)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signature of attachControl"
```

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
