import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial globe camera to `pitch` radians, where 0 looks straight down
 * at the ground and larger values tilt toward the horizon.
 *
 * A camera's pitch is clamped on every orientation change by
 * `getEffectivePitchMax(limits, radius)`. When `pitchDisabledRadiusScale` is set,
 * that maximum falls to `pitchMin` once the camera is zoomed out past
 * `4 * planetRadius`, which is where a new camera starts. Setting the scale to
 * `null` turns that feature off, so the maximum stays at `pitchMax` at every
 * radius. Pitch then holds through later zooming as well.
 *
 * Yaw, radius and centre are left as they are. The library may still normalise
 * yaw into [-π, π) and move the centre away from the poles, as it does on any
 * orientation change.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
  // Disable the radius-dependent pitch cap first, so the clamp applied by the
  // pitch setter uses the new limits.
  camera.limits.pitchDisabledRadiusScale = null;
  camera.pitch = pitch;
}
