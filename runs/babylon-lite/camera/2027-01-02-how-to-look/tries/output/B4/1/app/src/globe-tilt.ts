import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilts a globe camera to `pitch` radians, measured from looking straight down
 * at its centre point (0) toward the horizon. Zoom (radius), heading (yaw) and
 * centre point are left as they are.
 *
 * The library lowers the maximum pitch as the camera zooms out (see
 * `limits.pitchDisabledRadiusScale`), and a fully zoomed-out camera is forced
 * to look straight down. Without changing that, a pitch of 0.1–1.2 would be
 * clamped away at the default zoom. Setting the scale to `null` turns that rule
 * off for this camera, so the tilt holds at every zoom, including after the
 * app moves the camera nearer to or farther from the globe.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
	camera.limits.pitchDisabledRadiusScale = null;
	camera.pitch = pitch;
}
