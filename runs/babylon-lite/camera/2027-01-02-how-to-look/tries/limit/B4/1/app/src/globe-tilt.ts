import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial camera to `pitch` radians, measured from looking straight
 * down at the ground (0) toward the horizon.
 *
 * The library normally caps pitch according to zoom: `limits.pitchDisabledRadiusScale`
 * forces pitch down to `pitchMin` as the camera zooms out, and a new camera starts
 * fully zoomed out. That cap would silently flatten the view, so it is disabled
 * (`null` = full pitch at every radius). Pitch is then set directly, which keeps
 * the current yaw, centre and radius unchanged.
 *
 * Note: this turns off the library's zoom-dependent pitch limit for this camera,
 * so zooming out no longer flattens the view automatically.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    camera.pitch = pitch;
}
