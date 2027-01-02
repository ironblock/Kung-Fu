import { computeLocalBasis, type GeospatialCamera, type Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a geospatial camera's centre point to the ground point at the given
 * latitude and longitude (degrees; north and east positive) on the planet's
 * surface. Zoom (radius), yaw (heading) and pitch (tilt) are left unchanged.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // A new camera is centred on (radius, 0, 0), which is latitude 0, longitude 0.
    // Take east and north at that point from the library itself, so the result
    // follows the camera's own convention (including a right-handed build).
    const reference: Vec3 = { x: radius, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(reference, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    // Point on the sphere of the planet radius: the reference point rotated east by
    // the longitude and then north by the latitude.
    const ex = cosLat * cosLon * up.x + cosLat * sinLon * east.x + sinLat * north.x;
    const ey = cosLat * cosLon * up.y + cosLat * sinLon * east.y + sinLat * north.y;
    const ez = cosLat * cosLon * up.z + cosLat * sinLon * east.z + sinLat * north.z;

    camera.center = { x: radius * ex, y: radius * ey, z: radius * ez };
}
