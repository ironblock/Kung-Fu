I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "what limits the pitch"
run = "grep -nE -A 11 '^function getEffectivePitchMax' node_modules/@babylonjs/lite/lib/camera/geospatial-limits.js"
shows = "how the largest pitch is worked out from the camera's radius"

[[row]]
name = "the pitch limits of a new globe camera"
run = "grep -nE -A 14 '^function createGeospatialLimits' node_modules/@babylonjs/lite/lib/camera/geospatial-limits.js"
shows = "the values that a new camera's limits start with"

[[row]]
name = "when the pitch is clamped"
run = "grep -nE 'getEffectivePitchMax|radiusMax|limits' node_modules/@babylonjs/lite/lib/camera/geospatial-camera.js"
shows = "where the camera uses its limits, and the radius that it starts at"

[[row]]
name = "the globe camera's fields"
run = "sed -n -E '/declare interface (GeospatialCamera|GeospatialLimits) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declarations of GeospatialCamera and GeospatialLimits"
```

# Tilt the globe view

Our globe viewer uses the library's geospatial camera. Please write `src/globe-tilt.ts` exporting:

```ts
import type { GeospatialCamera } from "@babylonjs/lite";

export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void;
```

`pitch` is in radians, measured from looking straight down at the ground (0) toward the horizon. We pass values between 0.1 and 1.2. After the call the camera must really look at its centre point at that tilt, whatever the zoom. That includes the zoom a newly created camera starts at, which is fully zoomed out. Getting there must not change the zoom, the heading or the centre point. The camera must also stay at that tilt when the app later moves it nearer to or farther from the globe.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
