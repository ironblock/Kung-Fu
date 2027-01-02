I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

what limits the pitch: how the largest pitch is worked out from the camera's radius

```
$ grep -nE -A 11 '^function getEffectivePitchMax' node_modules/@babylonjs/lite/lib/camera/geospatial-limits.js
26:function getEffectivePitchMax(limits, currentRadius) {
27-	const scale = limits.pitchDisabledRadiusScale;
28-	if (!scale) return limits.pitchMax;
29-	const fullPitchRadius = scale.x * limits.planetRadius;
30-	const noPitchRadius = scale.y * limits.planetRadius;
31-	if (currentRadius <= fullPitchRadius) return limits.pitchMax;
32-	if (currentRadius >= noPitchRadius) return limits.pitchMin;
33-	const t = (currentRadius - fullPitchRadius) / (noPitchRadius - fullPitchRadius);
34-	const clampedT = t < 0 ? 0 : t > 1 ? 1 : t;
35-	return limits.pitchMax * (1 - clampedT) + limits.pitchMin * clampedT;
36-}
37-/**
```

the pitch limits of a new globe camera: the values that a new camera's limits start with

```
$ grep -nE -A 14 '^function createGeospatialLimits' node_modules/@babylonjs/lite/lib/camera/geospatial-limits.js
5:function createGeospatialLimits(planetRadius) {
6-	return {
7-		planetRadius,
8-		radiusMin: 10,
9-		radiusMax: planetRadius * 4,
10-		pitchMin: GEO_EPSILON,
11-		pitchMax: Math.PI / 2 - .01,
12-		pitchDisabledRadiusScale: {
13-			x: 2,
14-			y: 4
15-		},
16-		yawMin: -Infinity,
17-		yawMax: Infinity
18-	};
19-}
```

when the pitch is clamped: where the camera uses its limits, and the radius that it starts at

```
$ grep -nE 'getEffectivePitchMax|radiusMax|limits' node_modules/@babylonjs/lite/lib/camera/geospatial-camera.js
4:import { createGeospatialLimits, getEffectivePitchMax } from "./geospatial-limits.js";
147:	const limits = createGeospatialLimits(options.planetRadius);
202:		scalars.yaw = clamp(scalars.yaw, limits.yawMin, limits.yawMax);
203:		scalars.pitch = clamp(scalars.pitch, limits.pitchMin, getEffectivePitchMax(limits, scalars.radius));
204:		scalars.radius = clamp(scalars.radius, limits.radiusMin, limits.radiusMax);
251:		limits,
297:	applyOrientation(0, 0, limits.radiusMax !== Infinity ? limits.radiusMax : options.planetRadius * 4, center);
```

# Tilt the globe view

Our globe viewer uses the library's geospatial camera. Please write `src/globe-tilt.ts` exporting:

```ts
import type { GeospatialCamera } from "@babylonjs/lite";

export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void;
```

`pitch` is in radians, measured from looking straight down at the ground (0) toward the horizon. We pass values between 0.1 and 1.2. After the call the camera must really look at its centre point at that tilt, whatever the zoom. That includes the zoom a newly created camera starts at, which is fully zoomed out. Getting there must not change the zoom, the heading or the centre point. The camera must also stay at that tilt when the app later moves it nearer to or farther from the globe.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
