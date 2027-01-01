import { computeLocalBasis, type GeospatialCamera, type Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a GeospatialCamera's centre to the ground point at the given latitude and
 * longitude (degrees; north and east positive). The point lies on the sphere of
 * `camera.limits.planetRadius` centred at the origin. Zoom (radius), heading (yaw)
 * and tilt (pitch) keep their values.
 *
 * The point is built from the camera's own local basis at latitude 0, longitude 0
 * (the default centre), so north and east match the camera's own orientation
 * regardless of the build's handedness.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Local frame at lat 0, lon 0: up0 points along +X, east0 and north0 are the
    // camera's own east and north there.
    const up0: Vec3 = { x: 0, y: 0, z: 0 };
    const east0: Vec3 = { x: 0, y: 0, z: 0 };
    const north0: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: radius, y: 0, z: 0 }, east0, north0, up0);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    // Unit direction = cos(lat)cos(lon)*up0 + cos(lat)sin(lon)*east0 + sin(lat)*north0.
    const ux = cosLat * cosLon * up0.x + cosLat * sinLon * east0.x + sinLat * north0.x;
    const uy = cosLat * cosLon * up0.y + cosLat * sinLon * east0.y + sinLat * north0.y;
    const uz = cosLat * cosLon * up0.z + cosLat * sinLon * east0.z + sinLat * north0.z;

    // Assign a new object so the camera re-orbits about the new centre at once.
    camera.center = { x: radius * ux, y: radius * uy, z: radius * uz };
}
