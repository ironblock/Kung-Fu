I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

@BOX@/app/camera-notes.md holds notes on how the library's camera code behaves. They were written from the source code of this exact release, and a second reader checked each one against it. Most are also backed by a test that passed. Read them first. Rely on them, and do not check them against the library again. Look in the library only for what they do not say.

# Centre the globe camera on a latitude and longitude

Our search box returns places as latitude and longitude in degrees. Please write `src/center-on.ts` exporting:

```ts
import type { GeospatialCamera } from "@babylonjs/lite";

export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void;
```

It moves the camera's centre point, and with it the camera's view, to the ground point at that latitude and longitude, on the planet's surface (a sphere of the camera's planet radius, centred at the origin). The zoom, heading and tilt stay as they were.

Latitude is positive to the north, longitude positive to the east. Latitude 0, longitude 0 is the point a newly created camera is centred on. North and east must be the camera's own: a camera centred there and given a heading of 90° (east) must be looking toward the places of positive longitude. We pass latitudes between -80 and 80.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
