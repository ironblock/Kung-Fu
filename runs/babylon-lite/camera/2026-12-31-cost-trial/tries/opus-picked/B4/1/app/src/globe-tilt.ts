import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a geospatial camera to `pitch` radians (0 = looking straight down,
 * towards π/2 = horizon) around its current centre point, keeping zoom
 * (radius), heading (yaw) and centre unchanged.
 *
 * By default the library forces the pitch towards `pitchMin` (≈0) as the camera
 * zooms out between 2× and 4× the planet radius, and a new camera starts at
 * 4× the planet radius. So the tilt would be lost at the start zoom and on later
 * zoom-out. We turn that limit off (`pitchDisabledRadiusScale = null`) so the
 * tilt is kept at every radius.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    const limits = camera.limits;

    // Keep the tilt at any zoom, now and when the radius changes later.
    limits.pitchDisabledRadiusScale = null;

    // Make sure the requested pitch is inside the pitch range. The defaults
    // (0.001 .. π/2 - 0.01) already cover 0.1 .. 1.2; this only matters if the
    // range was narrowed elsewhere.
    if (pitch < limits.pitchMin) limits.pitchMin = pitch;
    if (pitch > limits.pitchMax) limits.pitchMax = pitch;

    // One recompute, which runs even if `pitch` equals the stored value.
    // Yaw, radius and centre are passed through unchanged.
    setGeospatialOrientation(camera, {
        yaw: camera.yaw,
        pitch,
        radius: camera.radius,
        center: { x: camera.center.x, y: camera.center.y, z: camera.center.z },
    });
}
