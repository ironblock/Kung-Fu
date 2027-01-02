import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a globe camera to `pitch` radians, measured from looking straight down (0)
 * toward the horizon (π/2). The camera keeps its zoom (radius), heading (yaw) and
 * centre point.
 *
 * The library lowers the allowed pitch as the camera zooms out
 * (`limits.pitchDisabledRadiusScale`). A new camera starts fully zoomed out, where
 * that ceiling is `pitchMin`, so any requested tilt would be clamped back to ~0.
 * Setting the scale to `null` turns that feature off, so the ceiling stays at
 * `limits.pitchMax` at every radius. The tilt then survives later zoom changes.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
	camera.limits.pitchDisabledRadiusScale = null;
	// Applies the orientation in one recompute, always (unlike the `pitch` setter,
	// which skips when the value is unchanged).
	setGeospatialOrientation(camera, { pitch });
}
