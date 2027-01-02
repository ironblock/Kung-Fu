import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a globe camera to `pitch` radians, measured from looking straight down
 * at the ground (0) toward the horizon.
 *
 * The library disables pitch as the camera zooms out (`pitchDisabledRadiusScale`),
 * and a new camera starts fully zoomed out, where that rule forces pitch to ~0.
 * To make the tilt hold at every zoom, this turns that rule off for this camera's
 * limits (`null` = full pitch at every radius). Zoom, heading and centre are left
 * as they are; only the pitch changes.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
	camera.limits.pitchDisabledRadiusScale = null;
	camera.pitch = pitch;
}
