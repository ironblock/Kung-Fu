import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians, measured from looking
 * straight down at the ground (0) toward the horizon.
 *
 * Yaw, radius and centre are left as they are. The tilt is kept at any zoom:
 * the library's default `pitchDisabledRadiusScale` caps pitch by radius (a new
 * camera starts at 4 × planetRadius, where pitch is forced to about 0), so that
 * cap is removed from this camera's limits.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    // Full pitch at every radius. Limits are read when the next orientation is
    // applied, so this takes effect in the call below.
    camera.limits.pitchDisabledRadiusScale = null;

    // Always re-runs the clamp, even if the pitch value is unchanged. Yaw,
    // radius and centre are read from the camera and written back unchanged.
    setGeospatialOrientation(camera, { pitch });
}
