I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

what the matrix getters return: what each matrix getter returns

```
$ grep -nE '^function get(View|Projection|ViewProjection)Matrix|_(view|proj|vp)Cache|^[[:space:]]+return (v|p|vp);' node_modules/@babylonjs/lite/lib/camera/camera.js
18:function getViewMatrix(camera) {
20:	if (camera._viewVer === ver) return camera._viewCache;
21:	const v = camera._viewCache;
50:	return v;
98:function getProjectionMatrix(camera, aspectRatio) {
100:	if (camera._projVer === ver && camera._projAspect === aspectRatio) return camera._projCache;
101:	const p = camera._projCache;
106:	return p;
109:function getViewProjectionMatrix(camera, aspectRatio) {
111:	if (camera._vpVer === ver && camera._vpAspect === aspectRatio) return camera._vpCache;
112:	const vp = camera._vpCache;
116:	return vp;
```

# How far did that point slide?

We draw motion trails behind highlighted points. Please write `src/screen-shift.ts` exporting:

```ts
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };
export interface ShiftTracker { mark(): void; shift(point: Vec): { dx: number; dy: number } }
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker;
```

`mark()` remembers the camera's view as it is at that moment; `trackScreenShift` marks once when it is created. `shift(point)` says how far the picture of the world-space `point` has moved on the canvas between the last mark and the camera as it is now, in CSS pixels, `dx` to the right and `dy` down. Between the calls the app may move, turn or zoom the camera, including by changing its field of view. The camera renders to the whole canvas; our points are in front of it.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
