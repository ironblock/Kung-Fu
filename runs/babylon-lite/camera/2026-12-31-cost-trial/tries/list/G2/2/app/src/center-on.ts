import { computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a GeospatialCamera's centre to the globe point at the given latitude and
 * longitude (degrees). Latitude is positive north, longitude positive east, in the
 * camera's own north/east frame. Yaw (heading), pitch (tilt) and radius (zoom) are kept.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const R = camera.limits.planetRadius;

    // Take east and north from the library itself, at the point centred at
    // longitude 0 and latitude 0 (a new camera's centre, (R, 0, 0)). This way the
    // sign of east follows the library's handedness build, not a fixed guess.
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: R, y: 0, z: 0 }, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const a = cosLat * Math.cos(lon);
    const b = cosLat * Math.sin(lon);
    const c = Math.sin(lat);

    const center: Vec3 = {
        x: R * (a * up.x + b * east.x + c * north.x),
        y: R * (a * up.y + b * east.y + c * north.y),
        z: R * (a * up.z + b * east.z + c * north.z),
    };

    // Passing only `center` keeps the current yaw, pitch and radius. The setter
    // re-orbits at once, so no in-place write is needed.
    setGeospatialOrientation(camera, { center });
}
