import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/** Relative tolerance used to decide that the camera sits on the target. */
const RELATIVE_EPSILON = 1e-6;

/**
 * Fly the geospatial camera to `place` over `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera is at `place` once the flight promise settles, and `false`
 * if the flight was stopped before reaching it (another fly-to, user input, etc.).
 *
 * The library resolves the flight promise both on arrival and on interruption, so arrival
 * is decided by comparing the camera's final state with the target rather than by the promise.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    // Copy the target so later mutation of `place` cannot affect the comparison.
    const target: Place = {
        yaw: place.yaw,
        pitch: place.pitch,
        radius: place.radius,
        center: { x: place.center.x, y: place.center.y, z: place.center.z },
    };

    await flyGeospatialCameraToAsync(camera, scene, {
        yaw: target.yaw,
        pitch: target.pitch,
        radius: target.radius,
        center: { x: target.center.x, y: target.center.y, z: target.center.z },
        durationMs,
    });

    return isAt(camera, target);
}

function isAt(camera: GeospatialCamera, target: Place): boolean {
    const scale = Math.max(1, camera.limits.planetRadius);
    const eps = RELATIVE_EPSILON * scale;

    const dx = camera.center.x - target.center.x;
    const dy = camera.center.y - target.center.y;
    const dz = camera.center.z - target.center.z;
    if (Math.hypot(dx, dy, dz) > eps) return false;

    if (Math.abs(camera.radius - target.radius) > eps) return false;
    if (Math.abs(camera.pitch - target.pitch) > RELATIVE_EPSILON) return false;
    if (angularDistance(camera.yaw, target.yaw) > RELATIVE_EPSILON) return false;

    return true;
}

/** Smallest absolute difference between two angles, in radians. */
function angularDistance(a: number, b: number): number {
    const twoPi = 2 * Math.PI;
    let d = (a - b) % twoPi;
    if (d > Math.PI) d -= twoPi;
    if (d < -Math.PI) d += twoPi;
    return Math.abs(d);
}
