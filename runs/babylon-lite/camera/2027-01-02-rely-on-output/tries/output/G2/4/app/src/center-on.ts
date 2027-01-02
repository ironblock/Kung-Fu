import { computeLocalBasis } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and
 * longitude (degrees). Zoom (radius), heading (yaw) and tilt (pitch) are kept.
 *
 * Longitude and latitude follow the camera's own east and north. They are taken
 * from the camera's basis at the prime point (latitude 0, longitude 0), which is
 * where a new camera is centred. Heading 90° therefore looks toward increasing
 * longitude, whichever coordinate build is in use.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // Camera's own east, north and up at the prime point.
    const prime = { x: radius, y: 0, z: 0 };
    const east = { x: 0, y: 0, z: 0 };
    const north = { x: 0, y: 0, z: 0 };
    const up = { x: 0, y: 0, z: 0 };
    computeLocalBasis(prime, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const upWeight = cosLat * Math.cos(lon);
    const eastWeight = cosLat * Math.sin(lon);
    const northWeight = Math.sin(lat);

    camera.center = {
        x: radius * (upWeight * up.x + eastWeight * east.x + northWeight * north.x),
        y: radius * (upWeight * up.y + eastWeight * east.y + northWeight * north.y),
        z: radius * (upWeight * up.z + eastWeight * east.z + northWeight * north.z),
    };
}
