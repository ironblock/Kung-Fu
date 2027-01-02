import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians, measured from looking
 * straight down at the ground (0) toward the horizon.
 *
 * The library clamps pitch against `limits.pitchDisabledRadiusScale`, which
 * forces the pitch down to `pitchMin` as the camera zooms out (a new camera
 * starts fully zoomed out, where that clamp pins pitch to ~0). Setting that
 * field to `null` removes the radius-dependent clamp, so the requested tilt
 * holds at every zoom level, including after later zoom changes.
 *
 * Only pitch is changed: radius, yaw and centre are preserved.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, { pitch });
}
