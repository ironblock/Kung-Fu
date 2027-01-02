I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These notes say how the library's camera code behaves. They were written from the source code of this exact release, and each was checked against it. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

1. getViewMatrix, getProjectionMatrix and getViewProjectionMatrix return the camera's own cache object. A camera write leaves it alone; the next call of that getter by anyone (getViewProjectionMatrix calls the other two) after a change of pose, fov, nearPlane, farPlane, ortho or aspect overwrites it in place.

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
