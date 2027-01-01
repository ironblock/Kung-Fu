import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and longitude.
 *
 * The point lies on the planet surface (a sphere of `camera.limits.planetRadius`, centred at the
 * origin). Yaw, pitch and radius are left alone, so zoom, heading and tilt stay as they were.
 *
 * Latitude is positive to the north and longitude positive to the east, using the camera's own
 * north and east. Those come from the library's `computeLocalBasis`, so they match whichever
 * handedness build of the library is in use. Lat 0, lon 0 is the point a new camera is centred on.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    if (!Number.isFinite(latitudeDeg) || !Number.isFinite(longitudeDeg)) {
        throw new RangeError(`centerOnLatLon: latitude and longitude must be finite numbers (got ${latitudeDeg}, ${longitudeDeg})`);
    }

    // The camera's own local frame at lat 0, lon 0 (the point a new camera is centred on).
    // `up` is the geocentric normal there, `east` and `north` are the camera's own directions.
    const origin: Vec3 = { x: 1, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(origin, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);

    // Unit vector to the surface point, expressed in the camera's local frame at lat 0, lon 0.
    const wUp = cosLat * Math.cos(lon);
    const wEast = cosLat * Math.sin(lon);
    const wNorth = Math.sin(lat);

    const radius = camera.limits.planetRadius;
    camera.center = {
        x: radius * (wUp * up.x + wEast * east.x + wNorth * north.x),
        y: radius * (wUp * up.y + wEast * east.y + wNorth * north.y),
        z: radius * (wUp * up.z + wEast * east.z + wNorth * north.z),
    };
}
