import { computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

/**
 * Move the camera's centre point to the globe surface at `latitudeDeg` / `longitudeDeg`.
 *
 * Zoom (radius), heading (yaw) and tilt (pitch) are left unchanged.
 *
 * The local frame is taken from the library's own `computeLocalBasis`, so "north" and
 * "east" match the camera in both the left-handed and right-handed builds. The library
 * computes east with a cross product whose sign depends on the build, so hard-coding
 * east as +Y or -Y would be wrong in one of them.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;

    // The library's basis at the prime meridian on the equator (longitude 0, latitude 0).
    // `up0` points at that point, `east0` is the library's east there, and `north0` is the
    // library's north there (the library's north pole lies on the world +Z axis).
    const up0: Vec3 = { x: 0, y: 0, z: 0 };
    const east0: Vec3 = { x: 0, y: 0, z: 0 };
    const north0: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis({ x: 1, y: 0, z: 0 }, east0, north0, up0);

    const lat = (latitudeDeg * Math.PI) / 180;
    const lon = (longitudeDeg * Math.PI) / 180;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    // Point on the sphere: cos(lat) * (cos(lon) * up0 + sin(lon) * east0) + sin(lat) * north0.
    // Increasing longitude moves toward the library's east, and increasing latitude moves
    // toward its north.
    const centre: Vec3 = {
        x: radius * (cosLat * (cosLon * up0.x + sinLon * east0.x) + sinLat * north0.x),
        y: radius * (cosLat * (cosLon * up0.y + sinLon * east0.y) + sinLat * north0.y),
        z: radius * (cosLat * (cosLon * up0.z + sinLon * east0.z) + sinLat * north0.z),
    };

    // Only `center` is passed, so yaw, pitch and radius keep their current values.
    setGeospatialOrientation(camera, { center: centre });
}
