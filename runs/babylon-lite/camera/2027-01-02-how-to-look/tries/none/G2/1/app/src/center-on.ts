import { setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

/**
 * Centre a geospatial camera on the ground point at the given latitude and longitude.
 *
 * The camera's centre is moved to the point on the planet surface (radius
 * `camera.limits.planetRadius`, centred at the origin). Yaw, pitch and radius are left as they were.
 *
 * Axes follow the camera's own frame (left-handed default build of Babylon Lite). Its north is the
 * world +Z axis projected onto the tangent plane, and its east is `up × +Z`. At latitude 0,
 * longitude 0 (the point a new camera is centred on, `(R, 0, 0)`) that east is −Y, so increasing
 * longitude moves toward −Y. This gives:
 *
 *   x = R · cos(lat) · cos(lon)
 *   y = −R · cos(lat) · sin(lon)
 *   z = R · sin(lat)
 *
 * Latitude is positive north and longitude is positive east, in degrees.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    if (!Number.isFinite(latitudeDeg) || !Number.isFinite(longitudeDeg)) {
        throw new RangeError(`centerOnLatLon: latitude and longitude must be finite numbers (got ${latitudeDeg}, ${longitudeDeg})`);
    }

    const radius = camera.limits.planetRadius;
    const lat = (latitudeDeg * Math.PI) / 180;
    const lon = (longitudeDeg * Math.PI) / 180;
    const cosLat = Math.cos(lat);

    const center: Vec3 = {
        x: radius * cosLat * Math.cos(lon),
        y: -radius * cosLat * Math.sin(lon),
        z: radius * Math.sin(lat),
    };

    // Only the centre changes; yaw, pitch and radius keep their current values.
    setGeospatialOrientation(camera, { center });
}
