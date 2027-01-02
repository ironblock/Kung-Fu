I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

which way the globe camera's east points: how east, north and up are worked out at a point, in each build

```
$ sed -n -E '/^var WORLD_NORTH/,/^}/p;/^function computeLocalBasis/,/^}/p' node_modules/@babylonjs/lite/lib/camera/geospatial-camera.js
var WORLD_NORTH = {
	x: 0,
	y: 0,
	z: 1
};
function computeLocalBasis(worldPos, refEast, refNorth, refUp) {
	const upLen = Math.hypot(worldPos.x, worldPos.y, worldPos.z) || 1;
	refUp.x = worldPos.x / upLen;
	refUp.y = worldPos.y / upLen;
	refUp.z = worldPos.z / upLen;
	cross(_rightHanded ? WORLD_NORTH : refUp, _rightHanded ? refUp : WORLD_NORTH, refEast);
	if (lengthSq(refEast) < .001) cross(_rightHanded ? WORLD_RIGHT : refUp, _rightHanded ? refUp : WORLD_RIGHT, refEast);
	normalizeInPlace(refEast);
	cross(_rightHanded ? refUp : refEast, _rightHanded ? refEast : refUp, refNorth);
	normalizeInPlace(refNorth);
}
```

which build this is: the constant that tells the library's two builds apart

```
$ grep -nE '_rightHanded =' node_modules/@babylonjs/lite/lib/engine/coordinate-system.js node_modules/@babylonjs/lite/lib/engine/coordinate-system-rh.js
node_modules/@babylonjs/lite/lib/engine/coordinate-system.js:23:var _rightHanded = null;
node_modules/@babylonjs/lite/lib/engine/coordinate-system-rh.js:7:var _rightHanded = true;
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
