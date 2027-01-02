import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a globe camera so it looks at its centre point at `pitch` radians, where
 * 0 is straight down at the ground and pi/2 is the horizon.
 *
 * The library lowers the maximum pitch as the camera zooms out
 * (`limits.pitchDisabledRadiusScale`). A new camera starts fully zoomed out, where
 * that maximum is about 0, so the requested pitch would be clamped away. The
 * setting is cleared on this camera so the tilt holds at every zoom level,
 * including when the app changes the radius later. Zoom, yaw and centre are not changed.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    if (!Number.isFinite(pitch)) {
        throw new RangeError(`pitch must be a finite number, got ${pitch}`);
    }
    // Must be cleared before setting pitch, otherwise the zoom-dependent clamp applies.
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, { pitch });
}
