import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a GeospatialCamera so it looks at its centre point at `pitch` radians,
 * measured from looking straight down at the ground (0) toward the horizon.
 *
 * Only pitch changes. Radius (zoom), yaw (heading) and centre are left as they are.
 *
 * The library's default limits force pitch down to `pitchMin` once the camera is
 * at or beyond 4x the planet radius (which is where a new camera starts). To keep
 * the tilt at every zoom, `limits.pitchDisabledRadiusScale` is set to `null`, which
 * allows the full pitch range at any radius. The change is to this camera's limits
 * only; the rest of the limits (radius, yaw) are untouched.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    if (!Number.isFinite(pitch) || pitch < 0 || pitch >= Math.PI / 2) {
        throw new RangeError(`pitch must be in [0, π/2), got ${pitch}`);
    }

    camera.limits.pitchDisabledRadiusScale = null;

    // Written directly rather than through the `pitch` setter: that setter skips the
    // write when the value is unchanged, and the limit change has to be applied either way.
    setGeospatialOrientation(camera, { pitch });
}
