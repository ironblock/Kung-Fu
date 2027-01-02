import { setGeospatialOrientation, type GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilts a geospatial camera to `pitch` radians, measured from looking straight
 * down at the ground (0) toward the horizon. Zoom, heading (yaw) and centre
 * point are left unchanged.
 *
 * The camera's default limits cap pitch according to its radius (pitch is
 * forced toward `pitchMin` when zoomed out), which would undo the tilt at the
 * default zoom and whenever the camera is zoomed out later. Disabling
 * `pitchDisabledRadiusScale` removes that radius dependence, so the pitch holds
 * at every zoom. `pitchMax` (about π/2 − 0.01) still applies and is above the
 * 0.1–1.2 range this viewer uses.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, { pitch });
}
