import { computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point (and with it the view) to the ground point at the given
 * latitude / longitude, on the planet sphere (radius `camera.limits.planetRadius`, centred at the
 * origin). Yaw (heading), pitch (tilt) and radius (zoom) are kept.
 *
 * Latitude 0 / longitude 0 is the point a new camera is centred on, `(planetRadius, 0, 0)`.
 * North and east come from the camera's own local basis (`computeLocalBasis`, the function the
 * camera itself uses to turn yaw into a direction), so a yaw of π/2 always faces increasing
 * longitude — in the left-handed build and in the right-handed (`babylon-lite-rh`) build, where
 * "east" points along opposite world axes.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    // Camera frame at latitude 0, longitude 0: up = +X, north = +Z, east = ±Y depending on handedness.
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: 1, y: 0, z: 0 }, east, north, up);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const r = camera.limits.planetRadius;
    const cu = r * Math.cos(lat) * Math.cos(lon);
    const ce = r * Math.cos(lat) * Math.sin(lon);
    const cn = r * Math.sin(lat);

    setGeospatialOrientation(camera, {
        center: {
            x: up.x * cu + east.x * ce + north.x * cn,
            y: up.y * cu + east.y * ce + north.y * cn,
            z: up.z * cu + east.z * ce + north.z * cn,
        },
    });
}
