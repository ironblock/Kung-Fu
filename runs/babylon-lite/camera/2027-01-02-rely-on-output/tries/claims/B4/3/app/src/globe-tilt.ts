import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilts a geospatial camera to `pitch` (radians, 0 = straight down, toward the horizon)
 * around its current centre point, at any zoom level.
 *
 * The zoom (radius), heading (yaw) and centre are left unchanged.
 *
 * The camera's default `pitchDisabledRadiusScale` forces pitch toward `pitchMin` as it zooms
 * out, so a requested tilt could not hold at a distance. That feature is switched off here
 * (`pitchMax` then applies at every radius), which means the camera keeps this tilt when it is
 * moved nearer to or farther from the globe. Because of this, the camera will no longer
 * automatically level out to look straight down when zoomed far out.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    // Limits changes take effect on the next orientation write, so set them before the pitch write.
    camera.limits.pitchDisabledRadiusScale = null;
    camera.pitch = pitch;
}
