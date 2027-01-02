import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre (and so its view) to the ground point at `latitudeDeg` /
 * `longitudeDeg` on the planet surface (a sphere of `camera.limits.planetRadius`, centred at
 * the origin). Zoom (radius), heading (yaw) and tilt (pitch) are left as they were.
 *
 * The frame is the camera's own. Longitude 0 passes through the point a new camera is centred
 * on, and east/north there come from the library's `computeLocalBasis`, so heading 90° (east)
 * looks toward increasing longitude, whichever handedness the build uses. Latitude is measured
 * toward the library's north pole.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Local frame at the longitude-0 reference point, taken from the library itself.
    const reference: Vec3 = { x: radius, y: 0, z: 0 };
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(reference, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    // Unit direction of the point: cos(lat)·(cos(lon)·up + sin(lon)·east) + sin(lat)·north.
    const horizontal = cosLat * Math.cos(lon);
    const eastward = cosLat * Math.sin(lon);

    camera.center = {
        x: radius * (horizontal * up.x + eastward * east.x + sinLat * north.x),
        y: radius * (horizontal * up.y + eastward * east.y + sinLat * north.y),
        z: radius * (horizontal * up.z + eastward * east.z + sinLat * north.z),
    };
}
