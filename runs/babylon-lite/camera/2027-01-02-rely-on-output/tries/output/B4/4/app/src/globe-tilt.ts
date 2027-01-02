import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a globe camera to `pitch` radians, measured from looking straight down at
 * the ground (0) toward the horizon. Yaw, radius and centre are left unchanged.
 *
 * The library limits pitch as the camera zooms out (see `getEffectivePitchMax`):
 * past `pitchDisabledRadiusScale.y * planetRadius` pitch is forced to `pitchMin`,
 * which is what a new camera starts at. Setting `pitchDisabledRadiusScale` to
 * `null` turns that limit off for this camera, so the requested pitch holds at
 * every zoom level, including when the camera is moved later.
 *
 * @throws RangeError if `pitch` is not finite or lies outside the camera's
 *   `pitchMin`..`pitchMax` range (the library would otherwise clamp it silently).
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
	const limits = camera.limits;
	if (!Number.isFinite(pitch) || pitch < limits.pitchMin || pitch > limits.pitchMax) {
		throw new RangeError(
			`pitch must be within [${limits.pitchMin}, ${limits.pitchMax}], got ${pitch}`,
		);
	}

	// Must be cleared before setting the pitch, otherwise the pitch setter clamps
	// to the zoom-dependent maximum (pitchMin at the fully zoomed-out radius).
	limits.pitchDisabledRadiusScale = null;

	// The setter re-applies orientation with the current yaw, radius and centre.
	camera.pitch = pitch;
}
