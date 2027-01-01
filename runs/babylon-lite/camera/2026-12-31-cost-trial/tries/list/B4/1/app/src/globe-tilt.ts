import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a GeospatialCamera so it looks at its centre point at `pitch` radians from
 * straight down (0) toward the horizon. Zoom (radius), heading (yaw) and centre are kept.
 *
 * With the library's default limits, the allowed pitch falls to pitchMin (0.001) once the
 * radius passes 2 * planetRadius, and a new camera starts at 4 * planetRadius. So this also
 * sets `limits.pitchDisabledRadiusScale` to null, which allows the tilt at every zoom, and
 * it stays in place when the radius changes later.
 *
 * Throws if the camera does not end up at the requested pitch, for example because the
 * app has set `limits.pitchMax` below `pitch`.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, { pitch });
    if (Math.abs(camera.pitch - pitch) > 1e-9) {
        throw new RangeError(
            `tiltGlobeCamera: pitch ${pitch} not applied (camera pitch is ${camera.pitch}; check limits.pitchMin/pitchMax)`,
        );
    }
}
