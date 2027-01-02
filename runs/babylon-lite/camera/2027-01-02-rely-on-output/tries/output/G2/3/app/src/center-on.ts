import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and
 * longitude (degrees), on the sphere of the camera's planet radius centred at the
 * origin. Yaw (heading), pitch and radius (zoom) are left unchanged.
 *
 * Latitude 0, longitude 0 is the point a newly created camera is centred on. East
 * and north come from the library's own basis (`computeLocalBasis`), so the result
 * is correct in both the right-handed and the left-handed build.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Local frame at the default centre (radius, 0, 0): up, east and north there.
    const refCentre = { x: radius, y: 0, z: 0 };
    const refEast = { x: 0, y: 0, z: 0 };
    const refNorth = { x: 0, y: 0, z: 0 };
    const refUp = { x: 0, y: 0, z: 0 };
    computeLocalBasis(refCentre, refEast, refNorth, refUp);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    // Unit direction from the origin: cos(lat) * (cos(lon) * up + sin(lon) * east) + sin(lat) * north.
    const ringX = cosLon * refUp.x + sinLon * refEast.x;
    const ringY = cosLon * refUp.y + sinLon * refEast.y;
    const ringZ = cosLon * refUp.z + sinLon * refEast.z;

    // The setter keeps the current yaw, pitch and radius.
    camera.center = {
        x: radius * (cosLat * ringX + sinLat * refNorth.x),
        y: radius * (cosLat * ringY + sinLat * refNorth.y),
        z: radius * (cosLat * ringZ + sinLat * refNorth.z),
    };
}
