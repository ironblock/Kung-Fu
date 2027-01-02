I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These notes say how the library's camera code behaves. They were written from the source code of this exact release, and each was checked against it. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

1. attachFreeControl and attachConfigurableFreeControl turn on a drag of button 0, 1 or 2, no pointer lock (right drag turns right, down looks down): dx/angularSensitivity feeds a turn velocity, applied then times inertia each frame, until below camera.speed*0.001. Only turning frames clamp _pitch to +-(PI/2-0.01).

# Fast fly camera for a big world

Our open-world map is huge, and the library's free camera crawls across it. Please write `src/big-world-fly.ts` exporting:

```ts
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void;
```

It gives the camera the library's keyboard and mouse fly controls on that canvas, with one change: every movement key (W/A/S/D, the arrows, and the keys that rise and sink) moves the camera 20 times as far as the library's default controls move it while the key is held. Mouse look must stay exactly as the library's default: the same drag turns the camera by the same total amount once it has come to rest.

The returned function removes the controls: no listeners left on the canvas and nothing of ours left running each frame.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
