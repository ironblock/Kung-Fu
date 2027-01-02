import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Move the camera's centre point to the ground point at `latitudeDeg` / `longitudeDeg`
 * on the planet's surface. Yaw, pitch and radius are left as they were.
 *
 * Convention, taken from the camera's own frame at its default centre (+X):
 * north is +Z and east is -Y. Latitude 0 / longitude 0 is the point (R, 0, 0).
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;
    const lat = (latitudeDeg * Math.PI) / 180;
    const lon = (longitudeDeg * Math.PI) / 180;
    const cosLat = Math.cos(lat);

    setGeospatialOrientation(camera, {
        center: {
            x: radius * cosLat * Math.cos(lon),
            y: -radius * cosLat * Math.sin(lon),
            z: radius * Math.sin(lat),
        },
    });
}
