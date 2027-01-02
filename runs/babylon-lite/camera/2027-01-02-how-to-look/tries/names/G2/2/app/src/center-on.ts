import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the globe camera's centre point to the ground point at the given latitude and longitude
 * (degrees). Latitude is positive north, longitude positive east. Zoom, heading (yaw) and tilt
 * (pitch) are left unchanged.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // The library's own east/north/up at the reference point (latitude 0, longitude 0), which is
    // where a new camera is centred. Taking the axes from computeLocalBasis means east and north
    // match the camera's own frame in both the left- and right-handed builds.
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: radius, y: 0, z: 0 }, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    // Surface point = radius * (cos(lat) * (cos(lon) * up + sin(lon) * east) + sin(lat) * north).
    // Its longitude derivative at every point is along the camera's east, so increasing longitude
    // runs east, and the latitude derivative runs north.
    camera.center = {
        x: radius * (cosLat * (cosLon * up.x + sinLon * east.x) + sinLat * north.x),
        y: radius * (cosLat * (cosLon * up.y + sinLon * east.y) + sinLat * north.y),
        z: radius * (cosLat * (cosLon * up.z + sinLon * east.z) + sinLat * north.z),
    };
}
