import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial camera to `pitch` radians while keeping its zoom (radius),
 * heading (yaw) and centre point unchanged.
 *
 * `pitch` is measured from looking straight down at the ground (0) toward the
 * horizon (π/2).
 *
 * By default the library limits pitch by radius: a camera zoomed out to 4R or
 * beyond is forced to pitch ≈ 0, and pitch is only free within 2R. Setting
 * `pitchDisabledRadiusScale` to `null` removes that radius-based limit, so the
 * tilt holds at every zoom, including later moves nearer to or farther from
 * the globe. The limit object is mutated in place, so this affects the camera
 * and nothing else.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    // Must be set before the pitch write: the library reads the limits on each
    // orientation write, and the pitch write below is what applies them.
    camera.limits.pitchDisabledRadiusScale = null;

    // Write the pitch with the current yaw, radius and centre passed through
    // unchanged. Going through setGeospatialOrientation rather than the `pitch`
    // setter means the write is never skipped, even if the value already matches.
    setGeospatialOrientation(camera, {
        yaw: camera.yaw,
        pitch,
        radius: camera.radius,
        center: camera.center,
    });
}
