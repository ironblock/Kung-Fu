import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` (radians; 0 = looking straight down,
 * π/2 = horizon) without changing its zoom (radius), heading (yaw) or centre point.
 *
 * The library caps pitch by radius (`pitchDisabledRadiusScale`): beyond
 * 4 × planetRadius, which is where a new camera starts, the cap is `pitchMin`
 * (about 0.001), so any larger pitch is silently clamped. Setting that scale to
 * `null` removes the radius-dependent cap on this camera, so the requested pitch
 * holds at every zoom level, including when the app later moves the camera in or out.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
	camera.limits.pitchDisabledRadiusScale = null;
	setGeospatialOrientation(camera, { pitch });
}
