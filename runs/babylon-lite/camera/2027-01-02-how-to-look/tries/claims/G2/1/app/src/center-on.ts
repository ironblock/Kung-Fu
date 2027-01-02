import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and
 * longitude, on the planet surface (a sphere of the camera's planet radius, centred
 * at the origin). Zoom (radius), heading (yaw) and tilt (pitch) are left unchanged.
 *
 * Axes follow the GeospatialCamera convention: north is +Z and east is -Y, so at
 * latitude 0 / longitude 0 (on +X) a heading of 90° looks toward increasing longitude.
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
