import { computeLocalBasis, type GeospatialCamera, type Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and longitude.
 *
 * The point lies on the sphere of the camera's planet radius, centred at the origin. East and
 * north are taken from the camera's own tangent basis (`computeLocalBasis`), so the result is
 * correct for whichever handedness build of the library is in use.
 *
 * Zoom (`radius`), heading (`yaw`) and tilt (`pitch`) are left unchanged.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const planetRadius = camera.limits.planetRadius;

    // Basis at the reference point (latitude 0, longitude 0), which is where a new camera is centred.
    const refPoint: Vec3 = { x: planetRadius, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(refPoint, east, north, up);

    // Every point on the sphere is R * (cos(lat) * (cos(lon) * up + sin(lon) * east) + sin(lat) * north),
    // where (up, east, north) is the camera's basis at the reference point.
    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    const a = cosLat * cosLon;
    const b = cosLat * sinLon;
    const c = sinLat;

    camera.center = {
        x: planetRadius * (a * up.x + b * east.x + c * north.x),
        y: planetRadius * (a * up.y + b * east.y + c * north.y),
        z: planetRadius * (a * up.z + b * east.z + c * north.z),
    };
}
