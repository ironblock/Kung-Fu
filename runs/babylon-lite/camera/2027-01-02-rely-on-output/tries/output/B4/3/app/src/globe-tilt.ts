import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians, measured from looking
 * straight down at the ground (0) toward the horizon (π/2).
 *
 * The camera keeps its zoom (radius), heading (yaw) and centre point; only the
 * pitch changes.
 *
 * By default the library caps pitch as the camera zooms out
 * (`limits.pitchDisabledRadiusScale`). A new camera starts fully zoomed out,
 * where that cap is `pitchMin` (straight down), so a requested tilt would be
 * silently clamped to ~0. To make the tilt hold at every zoom, including when
 * the app later moves the camera nearer or farther, this function sets
 * `limits.pitchDisabledRadiusScale` to `null`, which gives full pitch range
 * (`pitchMin`..`pitchMax`) at every radius. This is a camera-wide change: any
 * other code using this camera also loses the zoom-dependent pitch cap.
 *
 * @param camera - The globe camera to tilt. Its limits are mutated.
 * @param pitch - Pitch in radians, within `camera.limits.pitchMin` ..
 *   `camera.limits.pitchMax`.
 * @throws RangeError if `pitch` is not finite or is outside the pitch limits.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    const { pitchMin, pitchMax } = camera.limits;
    if (!Number.isFinite(pitch) || pitch < pitchMin || pitch > pitchMax) {
        throw new RangeError(
            `pitch must be a finite value in [${pitchMin}, ${pitchMax}], got ${pitch}`,
        );
    }

    // Remove the zoom-dependent pitch cap before setting pitch, so the new
    // pitch is not clamped against the current (possibly fully zoomed-out) radius.
    camera.limits.pitchDisabledRadiusScale = null;

    // Setter re-applies orientation with the current yaw, radius and centre.
    camera.pitch = pitch;
}
