import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a GeospatialCamera to `pitch` radians, measured from looking straight down
 * (0) toward the horizon. Yaw, radius and centre are left unchanged.
 *
 * With the default limits, pitch is forced to `limits.pitchMin` once the radius is
 * beyond 2 * planetRadius, and a new camera starts at 4 * planetRadius. Setting the
 * pitch at that zoom would therefore be silently undone. Clearing
 * `pitchDisabledRadiusScale` removes that radius-based clamp, so the tilt holds at any
 * zoom, including later zoom changes.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    // A pitch-only orientation write always re-applies the orientation, and it does not
    // touch yaw, radius or centre.
    setGeospatialOrientation(camera, { pitch });
}
