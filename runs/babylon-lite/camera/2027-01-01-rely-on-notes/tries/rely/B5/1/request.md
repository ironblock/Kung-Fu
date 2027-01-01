I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

@BOX@/app/camera-notes.md holds notes on how the library's camera code behaves. They were written from the source code of this exact release, and a second reader checked each one against it. Most are also backed by a test that passed. Read them first. Rely on them, and do not check them against the library again. Look in the library only for what they do not say.

# Where to draw a map label

We draw HTML labels over our 3D terrain view. Please write `src/label-position.ts` exporting:

```ts
import type { Camera } from "@babylonjs/lite";

export function labelPosition(camera: Camera, canvas: HTMLCanvasElement, point: { x: number; y: number; z: number }): { x: number; y: number; visible: boolean };
```

The camera renders to the whole canvas. `x` and `y` give where the world-space `point` appears, in CSS pixels from the canvas's top-left corner. `visible` means the point is in front of the camera and inside the picture, however far away it is. Distant mountains beyond the camera's far clipping distance count as visible. A point in front of the camera but outside the picture is not visible, and `x` and `y` still say where it would be, past the edge, for an arrow. A point behind the camera is never visible.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
