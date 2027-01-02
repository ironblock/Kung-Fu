import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a globe camera to `pitch` radians (0 = straight down, toward the horizon
 * at π/2) while keeping its zoom, heading and centre point.
 *
 * The library caps the pitch by the camera's distance from its centre
 * (`limits.pitchDisabledRadiusScale`). A new camera starts fully zoomed out,
 * where that cap is `pitchMin`, so a tilt set then would be clamped away, and
 * any later zoom would clamp the stored pitch again. Setting the scale to `null`
 * gives full pitch at every radius, so the tilt holds as the camera moves.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    camera.pitch = pitch;
}
