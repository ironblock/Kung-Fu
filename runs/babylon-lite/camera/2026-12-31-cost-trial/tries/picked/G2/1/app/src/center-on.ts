import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre to the ground point at `latitudeDeg` / `longitudeDeg`
 * (degrees; north and east as the camera itself defines them). The point lies on the
 * planet surface, a sphere of `camera.limits.planetRadius` centred at the origin.
 * Zoom (radius), heading (yaw) and tilt (pitch) are left unchanged.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // The library's own local frame at the default centre, which is longitude 0 and
    // latitude 0 (+X on the planet). Taking east and north from computeLocalBasis keeps
    // this in step with the camera's yaw convention, whatever the build's handedness.
    const up = { x: 0, y: 0, z: 0 };
    const east = { x: 0, y: 0, z: 0 };
    const north = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: radius, y: 0, z: 0 }, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const alongUp = radius * cosLat * Math.cos(lon);
    const alongEast = radius * cosLat * Math.sin(lon);
    const alongNorth = radius * Math.sin(lat);

    camera.center = {
        x: alongUp * up.x + alongEast * east.x + alongNorth * north.x,
        y: alongUp * up.y + alongEast * east.y + alongNorth * north.y,
        z: alongUp * up.z + alongEast * east.z + alongNorth * north.z,
    };
}
