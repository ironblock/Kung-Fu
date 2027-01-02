I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "which way the globe camera's east points"
run = "sed -n -E '/^var WORLD_NORTH/,/^}/p;/^function computeLocalBasis/,/^}/p' node_modules/@babylonjs/lite/lib/camera/geospatial-camera.js"
shows = "how east, north and up are worked out at a point, in each build"

[[row]]
name = "which build this is"
run = "grep -nE '_rightHanded =' node_modules/@babylonjs/lite/lib/engine/coordinate-system.js node_modules/@babylonjs/lite/lib/engine/coordinate-system-rh.js"
shows = "the constant that tells the library's two builds apart"

[[row]]
name = "the calls for the globe's axes"
run = "grep -nE 'declare function (computeLocalBasis|createGeospatialCamera)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures of computeLocalBasis and createGeospatialCamera"

[[row]]
name = "the globe camera's fields"
run = "sed -n -E '/declare interface (GeospatialCamera|GeospatialLimits) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declarations of GeospatialCamera and GeospatialLimits"
```

# Centre the globe camera on a latitude and longitude

Our search box returns places as latitude and longitude in degrees. Please write `src/center-on.ts` exporting:

```ts
import type { GeospatialCamera } from "@babylonjs/lite";

export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void;
```

It moves the camera's centre point, and with it the camera's view, to the ground point at that latitude and longitude, on the planet's surface (a sphere of the camera's planet radius, centred at the origin). The zoom, heading and tilt stay as they were.

Latitude is positive to the north, longitude positive to the east. Latitude 0, longitude 0 is the point a newly created camera is centred on. North and east must be the camera's own: a camera centred there and given a heading of 90° (east) must be looking toward the places of positive longitude. We pass latitudes between -80 and 80.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
