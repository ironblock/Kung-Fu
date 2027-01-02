import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a globe camera's centre point to the ground point at the given latitude and longitude.
 *
 * The planet is a sphere of radius `camera.limits.planetRadius` centred at the origin. Yaw, pitch
 * (tilt) and radius (zoom) are left untouched, so the heading relative to north is preserved.
 *
 * The east and north axes are taken from the library's own `computeLocalBasis`, which follows the
 * build's handedness, so they match the camera's yaw convention (0 = north, PI/2 = east) in both
 * the left-handed default build and the right-handed `babylon-lite-rh` build.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    // Reference point: lat 0, lon 0, which is the point a new camera is centred on (+X).
    // Its camera-local east and north, from the library's own basis, give the ENU frame to
    // build every other point from.
    const ref: Vec3 = { x: 1, y: 0, z: 0 };
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(ref, east, north, up);

    // Point on the unit sphere: lon is measured from `ref` toward `east`, lat from the equator toward `north`.
    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);
    const sinLat = Math.sin(lat);

    const r = camera.limits.planetRadius;
    camera.center = {
        x: r * (cosLat * cosLon * ref.x + cosLat * sinLon * east.x + sinLat * north.x),
        y: r * (cosLat * cosLon * ref.y + cosLat * sinLon * east.y + sinLat * north.y),
        z: r * (cosLat * cosLon * ref.z + cosLat * sinLon * east.z + sinLat * north.z),
    };
}
