import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians without changing its zoom
 * (radius), heading (yaw) or centre point.
 *
 * `pitch` is measured from looking straight down (0) toward the horizon.
 *
 * The library lowers the maximum allowed pitch as the camera zooms out past
 * `pitchDisabledRadiusScale`, so a zoomed-out camera (including a newly created
 * one) would clamp any requested tilt back to almost straight down. Setting that
 * scale to `null` disables the zoom-dependent cap, so the tilt holds at every
 * zoom level, including when the camera is moved later.
 *
 * Note: this mutates `camera.limits`. Each camera from `createGeospatialCamera`
 * gets its own limits object, so other cameras are not affected.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    // Pass only the pitch. yaw, radius and centre keep their current values,
    // and this always recomputes the orientation, even if `pitch` equals the
    // stored value that was clamped earlier.
    setGeospatialOrientation(camera, { pitch });
}
