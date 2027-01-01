import { computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move a geospatial camera's centre point to the ground point at the given latitude and
 * longitude (degrees; north and east positive) on the planet surface. Zoom (radius), heading
 * (yaw) and tilt (pitch) are left unchanged.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // The camera's own east/north/up frame at the point where a new camera is centred
    // (latitude 0, longitude 0). Building the surface point from this frame keeps the
    // camera's north and east consistent with the geographic ones, whichever handedness
    // the library was built for.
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

    // Point on the sphere: R * (cos(lat) cos(lon) up0 + cos(lat) sin(lon) east0 + sin(lat) north0).
    const wUp = cosLat * cosLon;
    const wEast = cosLat * sinLon;
    const wNorth = sinLat;

    const center: Vec3 = {
        x: radius * (wUp * up.x + wEast * east.x + wNorth * north.x),
        y: radius * (wUp * up.y + wEast * east.y + wNorth * north.y),
        z: radius * (wUp * up.z + wEast * east.z + wNorth * north.z),
    };

    setGeospatialOrientation(camera, { center });
}
