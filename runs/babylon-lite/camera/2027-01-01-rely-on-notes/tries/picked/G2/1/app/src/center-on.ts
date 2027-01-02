import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a GeospatialCamera's centre point to the ground point at the given
 * latitude and longitude (degrees). Zoom (radius), heading (yaw) and tilt
 * (pitch) are left as they were.
 *
 * The planet is the origin-centred sphere of radius `camera.limits.planetRadius`.
 * The mapping follows the library's own local frame: latitude 0 / longitude 0 is
 * the +X axis (where a new camera is centred), north is +Z, and east (increasing
 * longitude) is the direction the library reports as east at that point.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;
    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);

    // Assigning `center` keeps yaw, pitch and radius, and re-derives the view.
    camera.center = {
        x: radius * cosLat * Math.cos(lon),
        y: -radius * cosLat * Math.sin(lon),
        z: radius * Math.sin(lat),
    };
}
