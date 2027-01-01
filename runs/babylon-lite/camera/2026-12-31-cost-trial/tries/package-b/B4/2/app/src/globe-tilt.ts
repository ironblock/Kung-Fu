import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians, measured from looking
 * straight down at the ground (0) toward the horizon.
 *
 * The camera keeps its zoom (radius), heading (yaw) and centre point.
 *
 * By default the library forces pitch toward straight-down as the camera zooms
 * out (`limits.pitchDisabledRadiusScale`). A newly created camera starts fully
 * zoomed out, where that default limit is effectively 0, so a tilt would be lost.
 * Setting the scale to `null` removes the zoom-dependent limit, so the pitch
 * stays at the requested value when the camera is later moved nearer or farther.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    if (!Number.isFinite(pitch)) {
        throw new RangeError(`tiltGlobeCamera: pitch must be a finite number, got ${pitch}`);
    }

    camera.limits.pitchDisabledRadiusScale = null;

    // Passing only `pitch` keeps yaw, radius and centre as they are.
    setGeospatialOrientation(camera, { pitch });
}
