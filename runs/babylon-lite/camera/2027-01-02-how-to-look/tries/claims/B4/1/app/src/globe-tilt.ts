import { setGeospatialOrientation, type GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial camera to `pitch` radians, measured from looking straight down at
 * the ground (0) toward the horizon. Zoom (radius), heading (yaw) and centre point are
 * left as they are.
 *
 * The library's default limits force pitch down to its minimum as the camera zooms out
 * (from 2 planet radii, fully by 4). Turning `pitchDisabledRadiusScale` off makes the
 * tilt hold at every radius, so it survives later zoom changes.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    if (!Number.isFinite(pitch)) {
        throw new RangeError(`tiltGlobeCamera: pitch must be a finite number, got ${pitch}`);
    }

    // Pitch is limited against the radius it is applied at. Disable the zoom-out pitch
    // falloff so the tilt is not forced back down when the radius changes.
    camera.limits.pitchDisabledRadiusScale = null;

    // One write, which sets the pitch at the current radius and centre. Passing only
    // `pitch` keeps the existing yaw, radius and centre.
    setGeospatialOrientation(camera, { pitch });

    // The library clamps silently to pitchMin/pitchMax. Fail loudly instead of leaving
    // the camera at a different tilt than the caller asked for.
    if (Math.abs(camera.pitch - pitch) > 1e-9) {
        throw new RangeError(
            `tiltGlobeCamera: pitch ${pitch} is outside the camera limits ` +
                `[${camera.limits.pitchMin}, ${camera.limits.pitchMax}]`,
        );
    }
}
