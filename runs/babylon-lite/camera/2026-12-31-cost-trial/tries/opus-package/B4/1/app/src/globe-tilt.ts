import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial camera to `pitch` radians (0 = looking straight down at the
 * ground, toward π/2 = the horizon), keeping its zoom (radius), heading (yaw) and
 * centre point unchanged.
 *
 * By default the library fades pitch out as the camera zooms away from the globe
 * (`limits.pitchDisabledRadiusScale` = {x: 2, y: 4}): from 2× the planet radius the
 * allowed pitch shrinks, and at 4× (where a new camera starts) it is forced to
 * `pitchMin`, i.e. straight down. That clamp is applied on every orientation change,
 * including zooming, so it is turned off here; otherwise the tilt would be ignored
 * when zoomed out and silently flattened when the app zooms out later.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    const limits = camera.limits;

    // Allow full pitch at every zoom level, now and after later zooms.
    limits.pitchDisabledRadiusScale = null;

    // Make sure the requested pitch is inside the static pitch range as well.
    if (pitch < limits.pitchMin) {
        limits.pitchMin = pitch;
    }
    if (pitch > limits.pitchMax) {
        limits.pitchMax = pitch;
    }

    // Re-apply the orientation in one go. Going through setGeospatialOrientation
    // (rather than `camera.pitch = pitch`) forces a recompute even if the stored
    // pitch already equals the requested value, and keeps yaw/radius/centre as they are.
    setGeospatialOrientation(camera, { pitch });
}
