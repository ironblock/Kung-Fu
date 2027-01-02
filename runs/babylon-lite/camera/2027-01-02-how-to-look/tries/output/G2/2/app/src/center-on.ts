import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at `latitudeDeg` / `longitudeDeg`
 * on the planet's surface (a sphere of `camera.limits.planetRadius` centred at the origin).
 *
 * Zoom (radius), heading (yaw) and tilt (pitch) are left unchanged.
 *
 * East and north come from the library's own `computeLocalBasis`, evaluated at the
 * lat 0 / lon 0 point (the point a new camera is centred on). That makes heading 0 point
 * north and heading π/2 point east at every centre, in both the left-handed and the
 * right-handed builds, because the library's basis already carries the build's sign.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Lat 0 / lon 0 is the point a newly created camera is centred on: (R, 0, 0).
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

    // Unit surface direction: cos(lat)·(cos(lon)·up + sin(lon)·east) + sin(lat)·north.
    const ax = cosLat * cosLon;
    const ay = cosLat * sinLon;
    const az = sinLat;

    camera.center = {
        x: radius * (ax * up.x + ay * east.x + az * north.x),
        y: radius * (ax * up.y + ay * east.y + az * north.y),
        z: radius * (ax * up.z + ay * east.z + az * north.z),
    };
}
