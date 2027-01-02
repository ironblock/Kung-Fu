I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

how a projected point is described: how each flag and each coordinate of the result is worked out

```
$ grep -nE 'result[.](behindCamera|offscreen|clipped|x|y|cssX|cssY) =' node_modules/@babylonjs/lite/lib/camera/world-to-screen.js
12:	result.x = viewport.x + (result.x + 1) * viewport.width * .5;
13:	result.y = viewport.y + (1 - result.y) * viewport.height * .5;
51:	result.behindCamera = behindCamera;
53:		result.x = result.y = result.z = result.cssX = result.cssY = NaN;
54:		result.clipped = true;
55:		result.offscreen = true;
63:		result.x = result.y = result.z = result.cssX = result.cssY = NaN;
64:		result.clipped = true;
65:		result.offscreen = true;
69:	result.x = viewport.x + (ndcX + 1) * viewport.width * .5;
70:	result.y = viewport.y + (1 - ndcY) * viewport.height * .5;
72:	result.cssX = result.x * ((options.cssWidth ?? options.backingWidth) / options.backingWidth);
73:	result.cssY = result.y * ((options.cssHeight ?? options.backingHeight) / options.backingHeight);
74:	result.offscreen = behindCamera || clipW < 0 || ndcX < -1 || ndcX > 1 || ndcY < -1 || ndcY > 1;
75:	result.clipped = result.offscreen || ndcZ < 0 || ndcZ > 1;
```

# Where to draw a map label

We draw HTML labels over our 3D terrain view. Please write `src/label-position.ts` exporting:

```ts
import type { Camera } from "@babylonjs/lite";

export function labelPosition(camera: Camera, canvas: HTMLCanvasElement, point: { x: number; y: number; z: number }): { x: number; y: number; visible: boolean };
```

The camera renders to the whole canvas. `x` and `y` give where the world-space `point` appears, in CSS pixels from the canvas's top-left corner. `visible` means the point is in front of the camera and inside the picture, however far away it is. Distant mountains beyond the camera's far clipping distance count as visible. A point in front of the camera but outside the picture is not visible, and `x` and `y` still say where it would be, past the edge, for an arrow. A point behind the camera is never visible.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
