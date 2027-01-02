I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

what reads the limit fields: each place that reads a limit field, and what makes that code run

```
$ grep -nE '^function (clampCameraToLimits|setCameraLimits|attachControl)|(lower|upper)RadiusLimit|_clampToLimits' node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js node_modules/@babylonjs/lite/lib/camera/arc-rotate.js
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:14:function clampCameraToLimits(camera) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:15:	if (camera.lowerRadiusLimit !== void 0 && camera.radius < camera.lowerRadiusLimit) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:16:		camera.radius = camera.lowerRadiusLimit;
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:18:	} else if (camera.upperRadiusLimit !== void 0 && camera.radius > camera.upperRadiusLimit) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:19:		camera.radius = camera.upperRadiusLimit;
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:45:*  2. Installs a self-clamp hook on the camera (`_clampToLimits`). The
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:60:function setCameraLimits(camera, limits, scene) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:65:	if ("lowerRadiusLimit" in limits) camera.lowerRadiusLimit = limits.lowerRadiusLimit;
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:66:	if ("upperRadiusLimit" in limits) camera.upperRadiusLimit = limits.upperRadiusLimit;
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:68:	camera._clampToLimits = enforce;
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:71:		if (camera._clampToLimits === enforce) camera._clampToLimits = void 0;
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:132:function attachControl(camera, canvas, scene, options) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate.js:89:				cam._clampToLimits?.();
```

# Orbit viewer with a zoom range

Our product viewer orbits a 3D model with the library's orbit (arc-rotate) camera. Please write `src/limited-orbit.ts` exporting:

```ts
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

export function attachLimitedOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext, minDistance: number, maxDistance: number): () => void;
```

It gives the camera the library's usual mouse and touch controls on that canvas: drag to orbit, mouse wheel and two-finger pinch to zoom. Zooming must keep working, but the camera's distance from the point it orbits must stay between `minDistance` and `maxDistance` on every frame, however hard the user scrolls or pinches. If the camera starts outside that range, bring it inside as soon as the function is called.

The returned function removes the controls: no listeners left on the canvas and nothing of ours left running each frame.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
