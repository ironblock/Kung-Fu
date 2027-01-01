import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point (and with it the view) to the ground point at
 * the given latitude/longitude, on a sphere of the camera's planet radius
 * centred at the origin. Yaw (heading), pitch (tilt) and radius (zoom) are kept.
 *
 * Latitude 0, longitude 0 is the centre of a newly created camera (+X).
 * North and east are taken from the camera's own local basis at that point, so
 * the result matches the camera's yaw convention (yaw = π/2 looks east, toward
 * positive longitude) in both the left-handed and the right-handed
 * (`babylon-lite-rh`) builds, where east at +X is -Y and +Y respectively.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const planetRadius = camera.limits.planetRadius;

    // The camera's own east/north at latitude 0, longitude 0.
    const east0: Vec3 = { x: 0, y: 0, z: 0 };
    const north0: Vec3 = { x: 0, y: 0, z: 0 };
    const up0: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: 1, y: 0, z: 0 }, east0, north0, up0);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const a = cosLat * Math.cos(lon); // along up0 (+X)
    const b = cosLat * Math.sin(lon); // along east0
    const c = sinLat; // along north0 (+Z)

    // Assign a new object: the `center` setter re-orbits with the current
    // yaw/pitch/radius (mutating the returned object in place would not).
    camera.center = {
        x: planetRadius * (a * up0.x + b * east0.x + c * north0.x),
        y: planetRadius * (a * up0.y + b * east0.y + c * north0.y),
        z: planetRadius * (a * up0.z + b * east0.z + c * north0.z),
    };
}
