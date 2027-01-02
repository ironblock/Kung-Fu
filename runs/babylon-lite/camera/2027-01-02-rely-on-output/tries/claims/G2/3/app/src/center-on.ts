import { computeLocalBasis, type GeospatialCamera, type Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a globe camera's centre point to the ground point at the given latitude and longitude.
 *
 * The point lies on the planet's surface (a sphere of `camera.limits.planetRadius`, centred at
 * the origin). North and east are taken from the library's own tangent basis
 * (`computeLocalBasis`), so they match the camera's yaw convention and the build's handedness.
 * Zoom (`radius`), heading (`yaw`) and tilt (`pitch`) are left unchanged.
 *
 * @param latitudeDeg  Latitude in degrees, positive north.
 * @param longitudeDeg Longitude in degrees, positive east. 0 is the basis point at the camera's
 *                     starting centre (on +X).
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Tangent basis at the reference point on the +X axis (lat 0, lon 0).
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

    // Unit direction of the ground point: (cos lat)(cos lon · up + sin lon · east) + sin lat · north.
    const ux = cosLat * cosLon * up.x + cosLat * sinLon * east.x + sinLat * north.x;
    const uy = cosLat * cosLon * up.y + cosLat * sinLon * east.y + sinLat * north.y;
    const uz = cosLat * cosLon * up.z + cosLat * sinLon * east.z + sinLat * north.z;

    camera.center = { x: radius * ux, y: radius * uy, z: radius * uz };
}
