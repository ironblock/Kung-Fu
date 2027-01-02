I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These notes say how the library's camera code behaves. They were written from the source code of this exact release, and each was checked against it. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

1. projectWorldToScreen and its ToRef form: a point behind the camera has behindCamera, offscreen and clipped true; one in frame but past farPlane or nearer than nearPlane only clipped. x/y are not clamped. A point on the camera plane gives NaN under perspective (clipW 0); under ortho clipW is 1 and x/y stay finite.
2. projectWorldToScreen and its ToRef form give x/y in canvas backing pixels (plus viewport.x/y, y down), z reverse-Z (1 at nearPlane, 0 at farPlane), cssX = x*cssWidth/backingWidth, cssY likewise (x, y if no css size is given). RangeError if a viewport or backing size is not finite and > 0, or one css size comes alone.

# Where to draw a map label

We draw HTML labels over our 3D terrain view. Please write `src/label-position.ts` exporting:

```ts
import type { Camera } from "@babylonjs/lite";

export function labelPosition(camera: Camera, canvas: HTMLCanvasElement, point: { x: number; y: number; z: number }): { x: number; y: number; visible: boolean };
```

The camera renders to the whole canvas. `x` and `y` give where the world-space `point` appears, in CSS pixels from the canvas's top-left corner. `visible` means the point is in front of the camera and inside the picture, however far away it is. Distant mountains beyond the camera's far clipping distance count as visible. A point in front of the camera but outside the picture is not visible, and `x` and `y` still say where it would be, past the edge, for an arrow. A point behind the camera is never visible.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
