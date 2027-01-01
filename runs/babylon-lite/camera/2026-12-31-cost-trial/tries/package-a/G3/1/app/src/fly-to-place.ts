import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

const TWO_PI = Math.PI * 2;
/** Angular tolerance (radians). The fly driver writes the exact target, so only float rounding is allowed. */
const ANGLE_TOLERANCE = 1e-9;
/**
 * Relative tolerance for radius and centre. The centre is produced by a slerp, and acos
 * loses precision on very short arcs, so allow a little more slack here.
 */
const RELATIVE_TOLERANCE = 1e-8;

/** Smallest absolute difference between two angles, accounting for wrap-around. */
function angleDistance(a: number, b: number): number {
    const d = Math.abs(a - b) % TWO_PI;
    return Math.min(d, TWO_PI - d);
}

/**
 * True when the camera is at `place`. The library's fly driver writes the exact target on its
 * final frame, and an interrupted flight never does, so this tells the two outcomes apart.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const c = camera.center;
    const centerScale = Math.max(1, Math.hypot(place.center.x, place.center.y, place.center.z));
    const centerError = Math.hypot(c.x - place.center.x, c.y - place.center.y, c.z - place.center.z);
    const radiusScale = Math.max(1, Math.abs(place.radius));
    return (
        angleDistance(camera.yaw, place.yaw) <= ANGLE_TOLERANCE &&
        angleDistance(camera.pitch, place.pitch) <= ANGLE_TOLERANCE &&
        Math.abs(camera.radius - place.radius) <= RELATIVE_TOLERANCE * radiusScale &&
        centerError <= RELATIVE_TOLERANCE * centerScale
    );
}

/**
 * Fly the geospatial camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera arrived at `place`, and `false` if the flight was stopped before
 * it got there, for example by another fly-to (from this function or elsewhere) or by user input.
 * Never rejects.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    try {
        // A new flight cancels any running one (library `_cancelFly`), so this settles the previous promise too.
        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs,
        });
        return isAtPlace(camera, place);
    } catch {
        return false;
    }
}
