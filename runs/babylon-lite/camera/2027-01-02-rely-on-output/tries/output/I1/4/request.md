I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

when a transition stops: what the first frame does, and what each later frame checks

```
$ grep -nE 'first|inertial|throw|!== last' node_modules/@babylonjs/lite/lib/camera/arc-rotate-interpolate.js
22:* core `ArcRotateCamera.interpolateTo`. On the first frame it discards any leftover
63:	let first = true;
65:		if (first) {
66:			first = false;
67:			camera.inertialAlphaOffset = 0;
68:			camera.inertialBetaOffset = 0;
69:			camera.inertialRadiusOffset = 0;
70:			camera.inertialPanningX = 0;
71:			camera.inertialPanningY = 0;
78:		} else if (camera.alpha !== lastAlpha || camera.beta !== lastBeta || camera.radius !== lastRadius || camera.target.x !== lastTarget.x || camera.target.y !== lastTarget.y || camera.target.z !== lastTarget.z) throw new Error("ArcRotate camera interpolation was interrupted.");
```

how a transition's promise settles: which ends of a transition resolve its promise, and which reject it

```
$ grep -nE 'step[(]|catch|reject|resolve' node_modules/@babylonjs/lite/lib/animation/frame-interpolation.js
2:/** Coerce an unknown rejection reason (e.g. `AbortSignal.reason`, which is typed `any`) to an Error. */
22:*   the returned promise rejects with the signal's reason. If it is already
24:* @returns A promise that resolves when `step` returns `false` (completed) and
25:*   rejects if `step` throws or the signal aborts.
28:	return new Promise((resolve, reject) => {
30:			reject(toError(signal.reason));
51:				shouldContinue = step(deltaSeconds);
52:			} catch (error) {
54:				reject(toError(error));
59:				resolve();
65:				reject(toError(signal.reason));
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
