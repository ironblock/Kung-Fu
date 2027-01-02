import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a globe camera to `pitch` radians, measured from looking straight down
 * at the ground (0) toward the horizon.
 *
 * The camera keeps its zoom (radius), heading (yaw) and centre point. The
 * library normally lowers the maximum pitch as the camera zooms out
 * (`limits.pitchDisabledRadiusScale`), and a fresh camera starts fully zoomed
 * out, where that maximum is essentially 0. So the zoom-dependent pitch limit
 * is turned off first. Otherwise the pitch would be clamped back to ~0 and
 * later zoom changes would clamp it too.
 *
 * Side effect: the limit is removed for this camera for good, so the pitch
 * set here holds at every zoom, and the mouse/keyboard controls can also
 * tilt at any zoom level.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    camera.pitch = pitch;
}
