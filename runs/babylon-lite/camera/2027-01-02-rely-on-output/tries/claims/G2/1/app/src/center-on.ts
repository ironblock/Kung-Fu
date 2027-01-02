import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a globe camera's centre point to the ground point at the given latitude and
 * longitude (degrees; north and east positive). Zoom, heading (yaw) and tilt (pitch)
 * are left unchanged.
 *
 * The frame is taken from the library's own `computeLocalBasis` at the point
 * latitude 0, longitude 0 (where a new camera is centred), so east and north match
 * the camera's own yaw convention in either build handedness.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Local east/north/up axes at latitude 0, longitude 0.
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: 1, y: 0, z: 0 }, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    // Point on the sphere: move around the centre's axis by longitude (from `up`
    // toward `east`), then tilt toward the pole by latitude.
    const center: Vec3 = {
        x: radius * (cosLat * (cosLon * up.x + sinLon * east.x) + sinLat * north.x),
        y: radius * (cosLat * (cosLon * up.y + sinLon * east.y) + sinLat * north.y),
        z: radius * (cosLat * (cosLon * up.z + sinLon * east.z) + sinLat * north.z),
    };

    // The centre setter keeps yaw, pitch and radius as they are.
    camera.center = center;
}
