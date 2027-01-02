import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a GeospatialCamera to `pitch` (radians; 0 = looking straight down at the
 * globe, π/2 = horizon) while keeping its zoom (radius), heading (yaw) and centre.
 *
 * The library caps pitch by the camera's radius when `limits.pitchDisabledRadiusScale`
 * is set, forcing it to ~0 when zoomed far out (a new camera starts fully zoomed out).
 * That cap is applied from the `limits` object the camera holds internally, so it is
 * disabled by mutating that object in place (replacing `camera.limits` would have no
 * effect). With the cap off, pitch stays at `pitch` at every zoom level, including
 * after later radius changes.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    const limits = camera.limits;
    if (!Number.isFinite(pitch) || pitch < limits.pitchMin || pitch > limits.pitchMax) {
        throw new RangeError(
            `tiltGlobeCamera: pitch ${pitch} is outside [${limits.pitchMin}, ${limits.pitchMax}]`,
        );
    }

    // Full pitch at every radius. Must happen before the pitch write below,
    // since limits changes take effect on the next orientation write.
    limits.pitchDisabledRadiusScale = null;

    // Writes only radius-independent pitch; yaw, radius and centre are untouched.
    camera.pitch = pitch;
}
