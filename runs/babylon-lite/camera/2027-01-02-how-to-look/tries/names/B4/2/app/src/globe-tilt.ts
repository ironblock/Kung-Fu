import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a globe camera to `pitch` radians (0 = straight down, toward the horizon as it grows).
 *
 * The library limits pitch by zoom: `getEffectivePitchMax` forces pitch down to
 * `pitchMin` once the radius passes `pitchDisabledRadiusScale.y * planetRadius`. A new
 * camera starts fully zoomed out, past that point, so a tilt set there would be
 * silently reset. Setting `pitchDisabledRadiusScale` to `null` turns that radius-based
 * limit off, so the tilt holds at every zoom. Only the pitch is assigned afterwards;
 * radius, yaw and centre are left as they are.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
	camera.limits.pitchDisabledRadiusScale = null;
	camera.pitch = pitch;
}
