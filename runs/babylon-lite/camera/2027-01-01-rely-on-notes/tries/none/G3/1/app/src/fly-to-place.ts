import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

const TWO_PI = Math.PI * 2;

/** Angular tolerance (radians) for yaw and pitch after a completed flight. */
const ANGLE_TOLERANCE = 1e-6;
/** Relative tolerance for radius, scaled by the larger of 1 and the target radius. */
const RADIUS_RELATIVE_TOLERANCE = 1e-9;
/**
 * Centre tolerance as a fraction of the planet radius. The library's great-circle
 * interpolation uses acos(), which loses precision for very short arcs, so the
 * centre can end up a few centimetres off even when the flight completed.
 */
const CENTER_RELATIVE_TOLERANCE = 1e-7;

/** True when `a` and `b` differ by less than `ANGLE_TOLERANCE` modulo 2π. */
function anglesMatch(a: number, b: number): boolean {
    const d = a - b;
    const wrapped = d - TWO_PI * Math.round(d / TWO_PI);
    return Math.abs(wrapped) <= ANGLE_TOLERANCE;
}

/**
 * The library's fly-to resolves both when it completes and when it is cancelled
 * (by another fly-to, or by user input), and it does not say which. So the
 * camera's final state is compared with the target. If the flight was cancelled
 * mid-way, the camera is still somewhere along the path and does not match.
 */
function hasArrived(camera: GeospatialCamera, place: Place): boolean {
    const c = camera.center;
    const t = place.center;
    const centerDistance = Math.hypot(c.x - t.x, c.y - t.y, c.z - t.z);
    const radiusTolerance = RADIUS_RELATIVE_TOLERANCE * Math.max(1, Math.abs(place.radius));
    const centerTolerance = CENTER_RELATIVE_TOLERANCE * camera.limits.planetRadius;

    return (
        anglesMatch(camera.yaw, place.yaw) &&
        anglesMatch(camera.pitch, place.pitch) &&
        Math.abs(camera.radius - place.radius) <= radiusTolerance &&
        centerDistance <= centerTolerance
    );
}

/**
 * Fly the camera smoothly to `place` over about `durationMs`, driven by the
 * scene's render loop.
 *
 * Resolves `true` if the camera arrived at `place`, and `false` if the flight was
 * stopped before it got there (for example because another fly-to started, from
 * this function or elsewhere in the app, or because of user input). Never rejects.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    try {
        // The library treats NaN or Infinity as a flight that never ends, so
        // fall back to 0 (the library then uses its 1 ms minimum).
        const duration = Number.isFinite(durationMs) ? Math.max(0, durationMs) : 0;

        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs: duration,
        });

        return hasArrived(camera, place);
    } catch {
        return false;
    }
}
