import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

// Relative tolerance for "the camera is at the place". A completed flight lands
// exactly on its target, so this only has to absorb floating-point error.
const REL_TOLERANCE = 1e-6;
const TAU = 2 * Math.PI;

function scalarNear(actual: number, target: number): boolean {
    return Math.abs(actual - target) <= REL_TOLERANCE * Math.max(1, Math.abs(target));
}

// yaw and pitch are wrapped by the camera, so compare them on the circle.
function angleNear(actual: number, target: number): boolean {
    let d = (actual - target) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return Math.abs(d) <= REL_TOLERANCE * Math.max(1, Math.abs(target));
}

function centerNear(camera: GeospatialCamera, target: Place["center"]): boolean {
    const c = camera.center;
    const dx = c.x - target.x;
    const dy = c.y - target.y;
    const dz = c.z - target.z;
    const dist = Math.hypot(dx, dy, dz);
    const scale = Math.max(1, Math.hypot(target.x, target.y, target.z));
    return dist <= REL_TOLERANCE * scale;
}

function atPlace(camera: GeospatialCamera, place: Place): boolean {
    return (
        angleNear(camera.yaw, place.yaw) &&
        angleNear(camera.pitch, place.pitch) &&
        scalarNear(camera.radius, place.radius) &&
        centerNear(camera, place.center)
    );
}

/**
 * Fly the geospatial camera to `place` over about `durationMs`.
 *
 * Resolves `true` if the camera is at the place when the flight ends, and `false`
 * if the flight was stopped first (by another fly-to or by user input). The
 * library's promise resolves in both cases, so the result is decided by comparing
 * the camera's state with the target once the promise settles.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    try {
        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs,
        });
    } catch {
        // flyGeospatialCameraToAsync does not reject; this is a defensive guard.
        return false;
    }
    return atPlace(camera, place);
}
