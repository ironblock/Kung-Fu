I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "when a transition stops"
run = "grep -nE 'first|inertial|throw|!== last' node_modules/@babylonjs/lite/lib/camera/arc-rotate-interpolate.js"
shows = "what the first frame does, and what each later frame checks"

[[row]]
name = "how a transition's promise settles"
run = "grep -nE 'step[(]|catch|reject|resolve' node_modules/@babylonjs/lite/lib/animation/frame-interpolation.js"
shows = "which ends of a transition resolve its promise, and which reject it"

[[row]]
name = "the call for a transition"
run = "grep -nE 'declare function (interpolateArcRotateCamera|attachControl)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures of the transition and of the controls"
```

In the app, `goHome()` does this:

```ts
await interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 });
```

The camera has the library's usual controls on it, attached with the same scene: `attachControl(camera, canvas, scene)`. I need to know what that `await` does in three situations, so that I can decide where a try/catch belongs. Nothing else touches the camera in any of them.

(a) The user flicked the camera just before `goHome()` was called, so the camera is still coasting when the call is made. The user touches nothing after that.

(b) The transition is under way, and the user drags the camera with the mouse.

(c) The transition is about half way, and `goHome()` is called a second time. What does the first call's `await` do?

Please write the answer to `notes/go-home.json` in the app, with `"resolves"` or `"rejects"` for each:

```json
{ "a": "...", "b": "...", "c": "..." }
```

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
