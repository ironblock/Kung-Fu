I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

how a drag becomes a turn: the arithmetic from a pointer's move to the camera's angles

```
$ grep -nE 'angularSensibility|inertial(Alpha|Beta)Offset|camera[.]inertia;' node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js
24:		camera.inertialBetaOffset = 0;
27:		camera.inertialBetaOffset = 0;
31:		camera.inertialAlphaOffset = 0;
34:		camera.inertialAlphaOffset = 0;
166:			camera.inertialAlphaOffset = 0;
167:			camera.inertialBetaOffset = 0;
174:			const angularSensibility = camera.angularSensibility;
175:			camera.inertialAlphaOffset -= dx / angularSensibility;
176:			camera.inertialBetaOffset -= dy / angularSensibility;
245:		if (camera.inertialAlphaOffset !== 0 || camera.inertialBetaOffset !== 0) {
246:			camera.alpha += _rightHanded ? -camera.inertialAlphaOffset : camera.inertialAlphaOffset;
247:			camera.beta += camera.inertialBetaOffset;
250:			camera.inertialAlphaOffset = decayInertia(camera.inertialAlphaOffset, camera.inertia, ROTATION_EPSILON);
251:			camera.inertialBetaOffset = decayInertia(camera.inertialBetaOffset, camera.inertia, ROTATION_EPSILON);
```

# Faster orbit drag

Users find our orbit viewer sluggish to turn. Please write `src/fast-orbit.ts` exporting:

```ts
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

export function attachFastOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void;
```

It gives the orbit (arc-rotate) camera the library's standard mouse and touch controls on that canvas, with one change: a drag must turn the camera twice as far as the library's default controls turn it for the same mouse movement. That holds for left-right and up-down, and it includes the glide after the button is released. Zooming with the wheel stays exactly as the library's default does it.

The returned function removes the controls: no listeners left on the canvas and nothing of ours left running each frame.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
