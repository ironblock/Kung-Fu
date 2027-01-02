import { setGeospatialOrientation, type GeospatialCamera } from "@babylonjs/lite";

/**
 * Tilt a GeospatialCamera so that it looks at its centre point at `pitch`
 * radians, where 0 is straight down at the globe and larger values tilt toward
 * the horizon. Yaw, radius and centre are kept as they are.
 *
 * With the default limits, the camera's maximum pitch falls to `pitchMin`
 * (about 0) once its radius reaches 4 × planetRadius. A new camera starts at
 * that radius, so a pitch set there would be flattened straight away. The
 * radius-dependent pitch limit (`pitchDisabledRadiusScale`) is therefore turned
 * off, which leaves pitch free at every zoom level. Later zoom changes then keep
 * the tilt as well.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    setGeospatialOrientation(camera, {
        yaw: camera.yaw,
        pitch,
        radius: camera.radius,
        center: camera.center,
    });
}
