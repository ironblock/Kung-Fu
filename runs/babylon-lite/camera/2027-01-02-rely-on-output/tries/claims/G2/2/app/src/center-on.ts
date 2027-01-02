import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a GeospatialCamera's centre to the surface point at the given latitude and longitude.
 *
 * The planet is a sphere of `camera.limits.planetRadius` centred at the origin. The library's
 * frame is north = +Z and east = up × Z (left-handed build), so at longitude 0 east is -Y.
 * The mapping below follows that frame, so that a heading of 90° (east) looks toward
 * increasing longitude from any centre. Zoom (radius), heading (yaw) and tilt (pitch) are
 * left unchanged, because assigning `center` keeps them.
 *
 * @param camera - The camera to re-centre.
 * @param latitudeDeg - Latitude in degrees, positive north.
 * @param longitudeDeg - Longitude in degrees, positive east.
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
