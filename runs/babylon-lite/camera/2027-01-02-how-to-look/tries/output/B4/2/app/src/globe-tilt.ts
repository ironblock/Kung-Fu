import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a globe camera to `pitch` radians, measured from looking straight down at
 * the ground (0) toward the horizon. The zoom (radius), heading (yaw) and centre
 * point are left unchanged.
 *
 * The library's geospatial camera lowers its maximum pitch as it zooms out
 * (`pitchDisabledRadiusScale`), and a new camera starts fully zoomed out, where
 * that maximum is the minimum pitch (looking straight down). So this also turns
 * that radius-dependent limit off and pins `pitchMin` and `pitchMax` to `pitch`.
 * The tilt then stays the same when the radius changes, and the camera's
 * pitch controls cannot change it until this function is called again.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
	const limits = camera.limits;
	limits.pitchDisabledRadiusScale = null;
	limits.pitchMin = pitch;
	limits.pitchMax = pitch;
	setGeospatialOrientation(camera, { pitch });
}
