import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a geospatial camera's centre to the ground point at the given latitude and
 * longitude (degrees). Zoom (radius), heading (yaw) and tilt (pitch) are unchanged.
 *
 * The surface point is derived from the camera's own tangent frame. In the
 * left-handed build, Babylon Lite's `computeLocalBasis` gives, at longitude 0 /
 * latitude 0 (the new camera's centre, +X): east = -Y and north = +Z. Longitude
 * therefore increases toward -Y, so:
 *
 *   p = R * (cos(lat) * cos(lon), -cos(lat) * sin(lon), sin(lat))
 *
 * which makes d p / d lon point east and d p / d lat point north, matching the
 * camera's yaw (0 = north, pi/2 = east).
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
