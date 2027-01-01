import { computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point (and so its view) to the ground point at the given
 * latitude and longitude on the planet surface. Zoom (radius), heading (yaw) and tilt
 * (pitch) are left unchanged.
 *
 * Latitude is positive north, longitude positive east, both as the camera defines them.
 * Lat 0, lon 0 is the camera's default centre, (planetRadius, 0, 0).
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // The camera's own east / north / up frame at the default anchor. Taking these from the
    // camera's maths (rather than assuming axis signs) keeps east and north correct for both
    // the left-handed and right-handed builds of the library.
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
    const k = radius * cosLat;
    const center: Vec3 = {
        x: k * (cosLon * up.x + sinLon * east.x) + radius * sinLat * north.x,
        y: k * (cosLon * up.y + sinLon * east.y) + radius * sinLat * north.y,
        z: k * (cosLon * up.z + sinLon * east.z) + radius * sinLat * north.z,
    };

    // Only the centre is given, so yaw, pitch and radius keep their current values.
    setGeospatialOrientation(camera, { center });
}
