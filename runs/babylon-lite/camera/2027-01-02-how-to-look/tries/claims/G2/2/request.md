I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These notes say how the library's camera code behaves. They were written from the source code of this exact release, and each was checked against it. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

1. In GeospatialCamera north is +Z: at a center on +X, yaw 0 heads toward +Z and yaw PI/2 (east) toward -Y (+Y in a right-handed build); pitch 0 looks straight down. yaw and pitch are wrapped to [-PI, PI) before the limits clamp them, so yaw = 4 reads 4 - 2*PI and yaw = PI reads -PI.

# Centre the globe camera on a latitude and longitude

Our search box returns places as latitude and longitude in degrees. Please write `src/center-on.ts` exporting:

```ts
import type { GeospatialCamera } from "@babylonjs/lite";

export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void;
```

It moves the camera's centre point, and with it the camera's view, to the ground point at that latitude and longitude, on the planet's surface (a sphere of the camera's planet radius, centred at the origin). The zoom, heading and tilt stay as they were.

Latitude is positive to the north, longitude positive to the east. Latitude 0, longitude 0 is the point a newly created camera is centred on. North and east must be the camera's own: a camera centred there and given a heading of 90° (east) must be looking toward the places of positive longitude. We pass latitudes between -80 and 80.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
