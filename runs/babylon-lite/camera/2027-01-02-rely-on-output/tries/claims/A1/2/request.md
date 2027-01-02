I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These notes say how the library's camera code behaves. They were written from the source code of this exact release, and each was checked against it. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

1. Assigning a new object to ArcRotateCamera.target does not mark the camera dirty, nor do writes to that new object. They show up at the next alpha/beta/radius write that changes the value (cam.radius = cam.radius does not). Write target.x/y/z in place.

# Orbit around the picked part

Our product viewer orbits a model with the library's orbit (arc-rotate) camera. When the user double-clicks a part, the camera should turn around that part instead. Please write `src/focus.ts` exporting:

```ts
import type { ArcRotateCamera } from "@babylonjs/lite";

export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void;
```

After the call the camera orbits `point`: it keeps its angles and its distance, so it moves by the same offset as from the old centre to `point`, and it looks straight at `point`. This must show at once: our label code runs right after the call, in the same frame, and reads where the camera is and the view it gives. From then on, when the app changes the camera's angles or distance, the camera keeps orbiting `point`. The function may be called many times in a row.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
