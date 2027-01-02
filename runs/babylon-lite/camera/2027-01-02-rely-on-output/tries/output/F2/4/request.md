I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

where the free camera's controls take their heading: each place that sets or reads the heading, and what writes the target

```
$ grep -nE 'let _(yaw|pitch)|_(yaw|pitch) [-+]?=|target[.]set' node_modules/@babylonjs/lite/lib/camera/free-camera.js node_modules/@babylonjs/lite/lib/camera/free-camera-controls.js
node_modules/@babylonjs/lite/lib/camera/free-camera.js:39:	let _yaw = Math.atan2(dx, dz);
node_modules/@babylonjs/lite/lib/camera/free-camera.js:40:	let _pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
node_modules/@babylonjs/lite/lib/camera/free-camera.js:73:				_yaw = v;
node_modules/@babylonjs/lite/lib/camera/free-camera.js:86:				_pitch = v;
node_modules/@babylonjs/lite/lib/camera/free-camera-controls.js:64:			camera._yaw += _rightHanded ? -crY : crY;
node_modules/@babylonjs/lite/lib/camera/free-camera-controls.js:65:			camera._pitch -= crX;
node_modules/@babylonjs/lite/lib/camera/free-camera-controls.js:67:			camera._pitch = Math.max(-maxPitch, Math.min(maxPitch, camera._pitch));
node_modules/@babylonjs/lite/lib/camera/free-camera-controls.js:82:			camera.target.set(camera.position.x + sinY * cosP, camera.position.y + Math.sin(camera._pitch), camera.position.z + cosY * cosP);
```

# Walkthrough viewpoints

Our walkthrough flies a free camera with the library's usual keyboard and mouse controls; buttons jump to saved viewpoints. Please write `src/walkthrough.ts` exporting:

```ts
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };
export interface Walkthrough { readonly camera: FreeCamera; jumpTo(eye: Vec, target: Vec): void; dispose(): void }
export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough;
```

`camera` is the camera to show, at `eye` looking at `target`, and is also `scene.camera`. `jumpTo` puts the viewer at the new `eye`, looking at the new `target`, and the controls carry on from that view: W flies toward the new target, and a small mouse drag turns the view a little from there.

`dispose` removes the controls: no canvas listeners and nothing of ours running each frame.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
