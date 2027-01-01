I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

@BOX@/app/camera-notes.md holds notes on how the library's camera code behaves. They were written from the source code of this exact release, and a second reader checked each one against it. Most are also backed by a test that passed. Read them first. Rely on them, and do not check them against the library again. Look in the library only for what they do not say.

# Turntable tour

Our product page has a "Tour" button. Please write `src/turntable.ts` exporting:

```ts
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void>;
```

The camera is the library's orbit (arc-rotate) camera, and the scene's render loop is running. The call glides the camera around the model by `turns` full turns (we pass values such as 0.75, 1 and 2), always in the direction in which `alpha` grows, with the library's own smooth camera-transition easing and no jump at any frame. Its distance, its height angle and the point it looks at stay as they are. The promise resolves once the camera has arrived, with `alpha` equal to its starting value plus `2π · turns`. Nothing else moves the camera meanwhile.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
