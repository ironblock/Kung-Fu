import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a globe camera's centre point to the surface point at the given latitude and longitude.
 *
 * Zoom (radius), heading (yaw) and tilt (pitch) are left unchanged. Latitude is positive to the
 * camera's north and longitude positive to its east, as the camera itself defines them: the frame
 * is taken from the camera's own local basis at the reference point (planet radius, 0, 0), which is
 * where a newly created camera is centred. That basis follows the engine's handedness, so the
 * result is correct for both the left-handed and right-handed builds.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // The camera's own east / north / up at lat 0, lon 0.
    const reference: Vec3 = { x: radius, y: 0, z: 0 };
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(reference, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const upWeight = cosLat * Math.cos(lon);
    const eastWeight = cosLat * Math.sin(lon);
    const northWeight = Math.sin(lat);

    // Unit direction of the target point, scaled to the planet surface.
    camera.center = {
        x: radius * (upWeight * up.x + eastWeight * east.x + northWeight * north.x),
        y: radius * (upWeight * up.y + eastWeight * east.y + northWeight * north.y),
        z: radius * (upWeight * up.z + eastWeight * east.z + northWeight * north.z),
    };
}
