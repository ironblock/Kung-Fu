import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/**
 * Tolerance for "the camera is at the place". The library's flight promise
 * resolves with no value both when a flight completes and when it is cut short,
 * so arrival is decided from the camera's pose once the promise settles. The
 * final frame of a completed flight lands on the target up to floating-point
 * error, far below this tolerance. Angles are in radians; radius and centre
 * tolerances are relative to their magnitude.
 */
const ANGLE_TOLERANCE = 1e-7;
const RELATIVE_TOLERANCE = 1e-7;

const TWO_PI = Math.PI * 2;

/** Wrap an angle difference to [-π, π) so that, for example, 359° and 1° are 2° apart. */
function wrapAngle(a: number): number {
    return a - TWO_PI * Math.floor((a + Math.PI) / TWO_PI);
}

function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    if (Math.abs(wrapAngle(camera.yaw - place.yaw)) > ANGLE_TOLERANCE) return false;
    if (Math.abs(wrapAngle(camera.pitch - place.pitch)) > ANGLE_TOLERANCE) return false;

    const radiusScale = Math.max(1, Math.abs(place.radius));
    if (Math.abs(camera.radius - place.radius) > RELATIVE_TOLERANCE * radiusScale) return false;

    const c = camera.center;
    const dx = c.x - place.center.x;
    const dy = c.y - place.center.y;
    const dz = c.z - place.center.z;
    const centerScale = Math.max(
        1,
        Math.hypot(place.center.x, place.center.y, place.center.z),
    );
    return Math.hypot(dx, dy, dz) <= RELATIVE_TOLERANCE * centerScale;
}

/**
 * Smoothly fly the camera to `place` over about `durationMs`, driven by the
 * scene's render loop.
 *
 * Resolves `true` if the camera is at `place` when the flight ends, and `false`
 * if the flight was stopped before it got there (another fly-to started, from
 * this function or anywhere else, or user input interrupted it). Never rejects.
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
            center: place.center,
            durationMs,
        });
    } catch {
        return false;
    }
    return isAtPlace(camera, place);
}
