I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "how a flight's promise settles"
run = "grep -nE '_cancelFly|new Promise|resolve|reject|finish' node_modules/@babylonjs/lite/lib/camera/geospatial-camera-fly.js"
shows = "each place where a flight is ended, and what its promise then does"

[[row]]
name = "the call for a flight"
run = "grep -nE 'declare function (flyGeospatialCameraToAsync|normalizeRadians)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures of the flight and of the angle helper"

[[row]]
name = "a flight's options"
run = "sed -n -E '/declare interface (GeospatialFlyOptions) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declaration of GeospatialFlyOptions"

[[row]]
name = "the globe camera's fields"
run = "sed -n -E '/declare interface (GeospatialCamera) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declaration of GeospatialCamera"
```

# Fly to a place, and say whether we got there

Our globe viewer uses the library's geospatial camera and its fly-to animation. Please write `src/fly-to-place.ts` exporting:

```ts
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place { yaw: number; pitch: number; radius: number; center: { x: number; y: number; z: number } }
export function flyToPlace(camera: GeospatialCamera, scene: SceneContext, place: Place, durationMs: number): Promise<boolean>;
```

It flies the camera smoothly to `place` over about `durationMs`, driven by the scene's render loop. The promise settles once the flight is over and never rejects: `true` if the camera arrived at the place, `false` if the flight was stopped before it got there, for example because another fly-to started, from this function or anywhere else in the app. We open the place's info panel only on `true`. Our places are always within the camera's limits.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
