import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians, measured from looking
 * straight down at the ground (0) toward the horizon. Yaw (heading), radius
 * (zoom) and centre are left as they are.
 *
 * By default the library lowers the maximum allowed pitch as the camera zooms
 * out (`limits.pitchDisabledRadiusScale`), and it re-clamps pitch against that
 * limit on every orientation change. A new camera starts fully zoomed out, where
 * that limit is effectively zero, so a tilt set there would be flattened. The
 * scale is therefore set to `null` (full pitch at every radius), which lets the
 * tilt hold when the camera later moves nearer to or farther from the globe.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    if (!Number.isFinite(pitch)) {
        throw new RangeError(`tiltGlobeCamera: pitch must be a finite number, got ${pitch}`);
    }
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, { pitch });
}
