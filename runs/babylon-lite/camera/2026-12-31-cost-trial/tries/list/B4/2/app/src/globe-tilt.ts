import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial camera to `pitch` radians (0 = looking straight down at the
 * centre point, larger = toward the horizon) while keeping its yaw, radius and
 * centre unchanged.
 *
 * The library ties the maximum pitch to the radius by default
 * (`pitchDisabledRadiusScale`): from 2R outward pitch fades, and at 4R it is
 * forced to `pitchMin`. Any pitch written at the default zoom-out would be
 * clamped back to ~0, and later zoom changes would clamp it again. Setting
 * `pitchDisabledRadiusScale` to `null` removes that coupling (full pitch at any
 * radius), so the tilt holds whatever the zoom. This mutates the camera's
 * `limits` object, which is shared by everything that reads this camera.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    // Passing only `pitch` leaves yaw, radius and centre as they are; the
    // library clamps the pitch against the limits it now has.
    setGeospatialOrientation(camera, { pitch });
}
