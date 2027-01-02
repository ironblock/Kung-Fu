import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians, measured from looking
 * straight down at the ground (0) toward the horizon.
 *
 * Only pitch is changed: zoom (radius), heading (yaw) and centre are kept.
 *
 * The library clamps pitch by zoom distance by default, which forces pitch to
 * ~0 at and beyond 4x the planet radius (where new cameras start). To make the
 * requested tilt stick at any zoom, the radius-based pitch limit is disabled on
 * this camera. That change is persistent: later zoom changes will not alter the
 * tilt.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    if (!Number.isFinite(pitch)) {
        throw new RangeError(`tiltGlobeCamera: pitch must be a finite number, got ${pitch}`);
    }
    // Per the library's limit semantics, this takes effect on the next pitch write.
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, { pitch });
}
