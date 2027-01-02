import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and
 * longitude (degrees). Zoom (radius), heading (yaw) and tilt (pitch) are left as
 * they were; only `center` is assigned.
 *
 * Library axes (Babylon LH build, as used by this project): the geocentric up
 * axis at lat 0 / lon 0 is +X, north is +Z, and east is -Y. So a point is
 * x = R cos(lat) cos(lon), y = -R cos(lat) sin(lon), z = R sin(lat), which makes
 * increasing longitude run in the camera's own east direction.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;
    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    camera.center = {
        x: radius * cosLat * Math.cos(lon),
        y: -radius * cosLat * Math.sin(lon),
        z: radius * Math.sin(lat),
    };
}
