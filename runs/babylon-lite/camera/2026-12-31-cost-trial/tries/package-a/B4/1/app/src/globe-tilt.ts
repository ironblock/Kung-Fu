import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians (0 = looking straight down
 * at the ground, larger = toward the horizon) while keeping its zoom (radius),
 * heading (yaw) and centre point unchanged.
 *
 * The library's default limits (`pitchDisabledRadiusScale`) force pitch down to
 * `pitchMin` as the camera zooms out, so a plain `camera.pitch = pitch` is
 * silently clamped at the default starting zoom. Setting that scale to `null`
 * gives full pitch at every radius, so the tilt also holds when the camera is
 * later moved nearer to or farther from the globe.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, { pitch });
}
