I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These notes say how the library's camera code behaves. They were written from the source code of this exact release, and each was checked against it. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

1. flyGeospatialCameraToAsync never rejects. It resolves at a newer flight or, only while the scene runs frames, at its end or the frame after attachGeospatialControls pan, rotate or zoom input (a deltaY 0 wheel is none); if disposeScene clears frames mid-flight it stays pending. Stopped early, it moves no further.

# Fly to a place, and say whether we got there

Our globe viewer uses the library's geospatial camera and its fly-to animation. Please write `src/fly-to-place.ts` exporting:

```ts
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place { yaw: number; pitch: number; radius: number; center: { x: number; y: number; z: number } }
export function flyToPlace(camera: GeospatialCamera, scene: SceneContext, place: Place, durationMs: number): Promise<boolean>;
```

It flies the camera smoothly to `place` over about `durationMs`, driven by the scene's render loop. The promise settles once the flight is over and never rejects: `true` if the camera arrived at the place, `false` if the flight was stopped before it got there, for example because another fly-to started, from this function or anywhere else in the app. We open the place's info panel only on `true`. Our places are always within the camera's limits.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
