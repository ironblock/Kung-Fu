import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at `latitudeDeg` / `longitudeDeg` on the
 * planet surface. Zoom (radius), heading (yaw) and tilt (pitch) are left as they are.
 *
 * Latitude and longitude are measured in the camera's own east/north/up basis, as the library
 * builds it (`computeLocalBasis`), not with atan2 on the world axes. In the default left-handed
 * build the east direction at the starting centre is -Y, so atan2 would run longitude westward.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Basis at the point a newly created camera is centred on (latitude 0, longitude 0).
    const origin: Vec3 = { x: radius, y: 0, z: 0 };
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(origin, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    // Unit vector to the target: cos(lat) * (cos(lon) * up + sin(lon) * east) + sin(lat) * north.
    // The basis is orthonormal, so the result has length 1 and the centre sits on the sphere.
    camera.center = {
        x: radius * (cosLat * (cosLon * up.x + sinLon * east.x) + sinLat * north.x),
        y: radius * (cosLat * (cosLon * up.y + sinLon * east.y) + sinLat * north.y),
        z: radius * (cosLat * (cosLon * up.z + sinLon * east.z) + sinLat * north.z),
    };
}
