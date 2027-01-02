import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and
 * longitude (degrees), keeping yaw (heading), pitch (tilt) and radius (zoom).
 *
 * The library's frame, left-handed build (the default): north is +Z, so the north
 * pole is (0, 0, R). At lat 0, lon 0 the library's east is -Y (east = up × north),
 * so positive longitude runs toward -Y. Hence:
 *   x = R cos(lat) cos(lon)
 *   y = -R cos(lat) sin(lon)
 *   z = R sin(lat)
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;
    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);

    setGeospatialOrientation(camera, {
        center: {
            x: radius * cosLat * Math.cos(lon),
            y: -radius * cosLat * Math.sin(lon),
            z: radius * Math.sin(lat),
        },
    });
}
