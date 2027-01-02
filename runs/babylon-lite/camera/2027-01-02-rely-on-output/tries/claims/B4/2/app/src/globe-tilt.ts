import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a GeospatialCamera to `pitch` (radians; 0 = looking straight down at the
 * ground, larger = toward the horizon) without changing its zoom, heading or centre.
 *
 * By default the library limits pitch as the camera zooms out
 * (`limits.pitchDisabledRadiusScale`), so a camera at its starting radius would be
 * forced almost straight down. Setting that field to `null` gives full pitch at every
 * radius, so the tilt also holds when the camera is later moved nearer or farther.
 * This is a permanent change to the camera's limits.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    camera.pitch = pitch;
}
