import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians from looking straight down
 * (0) toward the horizon, without changing its zoom (radius), heading (yaw) or
 * centre point.
 *
 * Babylon Lite 1.39.0 clamps pitch against `getEffectivePitchMax(limits, radius)`
 * whenever the orientation changes. With the default `pitchDisabledRadiusScale`
 * ({ x: 2, y: 4 }), a camera zoomed out beyond 2x the planet radius has its
 * allowed pitch reduced, and at 4x (where a new camera starts) it is forced to
 * `pitchMin` (straight down). Setting `pitch` directly would therefore be
 * silently overridden. To keep the requested tilt at every zoom, the radius-based
 * pitch reduction is turned off for this camera first; the camera's own
 * `pitchMax`/`pitchMin` bounds still apply. The limits are set before the pitch
 * so the pitch is not clamped on the way in.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    if (!Number.isFinite(pitch)) {
        throw new RangeError(`tiltGlobeCamera: pitch must be a finite number, got ${pitch}`);
    }

    camera.limits.pitchDisabledRadiusScale = null;

    // Single orientation update; yaw, radius and centre keep their current values.
    setGeospatialOrientation(camera, { pitch });
}
