import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians, measured from looking
 * straight down at the ground (0) toward the horizon.
 *
 * The library's default limits flatten the allowed pitch as the camera zooms
 * out (`pitchDisabledRadiusScale`). A new camera starts fully zoomed out, where
 * that limit forces pitch to its minimum (looking straight down), so a plain
 * pitch assignment would be silently clamped. Clearing that scale removes the
 * radius-dependent reduction, so the requested tilt holds at every zoom level,
 * including when the app later moves the camera nearer or farther.
 *
 * Only pitch changes: yaw (heading), radius (zoom) and centre are preserved.
 * Note that this also disables the library's automatic pitch reduction when
 * zooming out, for this camera.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    // Order matters: the limit must be cleared before pitch is applied, or the
    // pitch would be clamped to the zoomed-out minimum immediately.
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, { pitch });
}
