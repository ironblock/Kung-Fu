import { computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and
 * longitude (degrees), on the sphere of the camera's planet radius centred at the origin.
 *
 * Zoom (radius), heading (yaw) and tilt (pitch) are left unchanged.
 *
 * Latitude is positive north, longitude positive east, as seen from the camera's own
 * frame: the east and north directions are taken from the library's `computeLocalBasis`
 * at the lat 0 / lon 0 point, which is where a new camera is centred. That keeps the
 * result consistent with the camera's heading, in either handedness build.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Local frame at the lat 0 / lon 0 point (radius, 0, 0).
    const up0: Vec3 = { x: 0, y: 0, z: 0 };
    const east0: Vec3 = { x: 0, y: 0, z: 0 };
    const north0: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: radius, y: 0, z: 0 }, east0, north0, up0);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const a = cosLat * Math.cos(lon); // weight on the lon 0 / lat 0 radial direction
    const b = cosLat * Math.sin(lon); // weight on east at lon 0
    const c = Math.sin(lat); // weight on north at lon 0 (pole axis)

    const center: Vec3 = {
        x: radius * (a * up0.x + b * east0.x + c * north0.x),
        y: radius * (a * up0.y + b * east0.y + c * north0.y),
        z: radius * (a * up0.z + b * east0.z + c * north0.z),
    };

    // Keep yaw, pitch and radius; only the centre moves.
    setGeospatialOrientation(camera, { center });
}
