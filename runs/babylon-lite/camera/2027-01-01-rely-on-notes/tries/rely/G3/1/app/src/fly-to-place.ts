import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/** Angular tolerance in radians. The final flight frame sets the exact target, so this only absorbs float error. */
const ANGLE_TOLERANCE = 1e-6;
/** Relative tolerance for radius and ECEF centre (scaled by magnitude, so it works at planet scale). */
const LENGTH_RELATIVE_TOLERANCE = 1e-6;

const TWO_PI = 2 * Math.PI;

/** Smallest absolute difference between two angles, in radians. */
function angleDistance(a: number, b: number): number {
    const d = (((a - b) % TWO_PI) + TWO_PI) % TWO_PI; // [0, 2π)
    return Math.min(d, TWO_PI - d);
}

/** True when the camera's orientation matches `place`. NaN on either side compares as not arrived. */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const yawOk = angleDistance(camera.yaw, place.yaw) <= ANGLE_TOLERANCE;
    const pitchOk = angleDistance(camera.pitch, place.pitch) <= ANGLE_TOLERANCE;

    const radiusScale = Math.max(1, Math.abs(place.radius));
    const radiusOk = Math.abs(camera.radius - place.radius) <= LENGTH_RELATIVE_TOLERANCE * radiusScale;

    const c = camera.center;
    const p = place.center;
    const centerScale = Math.max(1, Math.hypot(p.x, p.y, p.z));
    const centerOk = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) <= LENGTH_RELATIVE_TOLERANCE * centerScale;

    return yawOk && pitchOk && radiusOk && centerOk;
}

/**
 * Fly the camera smoothly to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera ended at `place`, and `false` if the flight was stopped before
 * reaching it (another fly-to, from this function or elsewhere, or user input). Never rejects.
 *
 * The library's promise resolves the same way on completion and on interruption, so arrival is
 * decided by comparing the camera's final orientation with `place` rather than by the promise.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    // The library turns a non-finite duration into a flight that never finishes, so refuse it up front.
    if (!Number.isFinite(durationMs)) return false;

    try {
        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs,
        });
    } catch {
        return false;
    }

    return isAtPlace(camera, place);
}
