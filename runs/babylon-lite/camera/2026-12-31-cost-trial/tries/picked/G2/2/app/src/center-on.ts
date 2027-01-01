import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Sign that turns a geographic longitude (positive east) into the angle used in
 * the sphere parametrisation x = cos(lat)·cos(lon·s), y = cos(lat)·sin(lon·s).
 *
 * The library's geospatial camera has north = +Z, so the poles lie on the Z axis.
 * Whether east is +Y or -Y at longitude 0 depends on the build's handedness
 * (the default build gives -Y; the right-handed build gives +Y). Ask the library's
 * own basis at the prime meridian rather than hard-coding either one.
 */
function eastSignAtPrimeMeridian(): 1 | -1 {
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: 1, y: 0, z: 0 }, east, north, up);
    return east.y < 0 ? -1 : 1;
}

/**
 * Move the camera's centre point to the ground point at the given latitude and
 * longitude, on the sphere of `camera.limits.planetRadius` centred at the origin.
 *
 * Zoom (radius), heading (yaw) and tilt (pitch) are left as they were. Heading is
 * measured from the camera's own north, so after the move a heading of 90° still
 * points east at the new centre.
 *
 * @param camera - The globe camera to re-centre.
 * @param latitudeDeg - Latitude in degrees, positive north.
 * @param longitudeDeg - Longitude in degrees, positive east.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;
    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD * eastSignAtPrimeMeridian();
    const cosLat = Math.cos(lat);

    camera.center = {
        x: radius * cosLat * Math.cos(lon),
        y: radius * cosLat * Math.sin(lon),
        z: radius * Math.sin(lat),
    };
}
