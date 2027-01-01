import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

const TWO_PI = Math.PI * 2;
/** Radians: yaw and pitch must match the place to within this. */
const ANGLE_TOL = 1e-9;
/** Relative tolerance on radius and on the centre's distance from the planet centre. */
const RELATIVE_TOL = 1e-9;
/**
 * Radians between the centre direction and the place's centre direction. Looser than
 * ANGLE_TOL because the library's great-circle slerp loses precision for tiny arcs
 * (about 1e-8 rad in the worst case).
 */
const CENTER_ANGLE_TOL = 1e-7;

/** Smallest difference between two angles, modulo 2π. */
function angleGap(a: number, b: number): number {
    const d = Math.abs(a - b) % TWO_PI;
    return Math.min(d, TWO_PI - d);
}

function isUsablePlace(place: Place): boolean {
    const c = place.center;
    return (
        Number.isFinite(place.yaw) &&
        Number.isFinite(place.pitch) &&
        Number.isFinite(place.radius) &&
        Number.isFinite(c.x) &&
        Number.isFinite(c.y) &&
        Number.isFinite(c.z) &&
        Math.hypot(c.x, c.y, c.z) > 0
    );
}

/**
 * True if the camera's current pose is the place's pose. The library reads yaw and
 * pitch back wrapped, and clamps pitch against the radius, so the comparison is
 * modulo 2π and uses the camera's own read-back values. A place outside the camera's
 * limits therefore never compares equal.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    if (angleGap(camera.yaw, place.yaw) > ANGLE_TOL) return false;
    if (angleGap(camera.pitch, place.pitch) > ANGLE_TOL) return false;

    const r = camera.radius;
    if (Math.abs(r - place.radius) > RELATIVE_TOL * Math.max(1, Math.abs(place.radius))) return false;

    const c = camera.center;
    const p = place.center;
    const magC = Math.hypot(c.x, c.y, c.z);
    const magP = Math.hypot(p.x, p.y, p.z);
    if (Math.abs(magC - magP) > RELATIVE_TOL * Math.max(1, magP)) return false;
    // Angle between the two directions via |a×b| and a·b, which stays accurate for tiny angles.
    const crossX = c.y * p.z - c.z * p.y;
    const crossY = c.z * p.x - c.x * p.z;
    const crossZ = c.x * p.y - c.y * p.x;
    const angle = Math.atan2(Math.hypot(crossX, crossY, crossZ), c.x * p.x + c.y * p.y + c.z * p.z);
    return angle <= CENTER_ANGLE_TOL;
}

/**
 * Fly the camera to `place` over `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera is at the place when the flight ends, and `false` if
 * the flight was stopped first (by another fly-to or by input) or could not start.
 * Never rejects.
 *
 * The library's promise resolves both when a flight finishes and when it is cut short,
 * so arrival is decided from the camera's pose once the promise settles.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    if (!isUsablePlace(place) || !Number.isFinite(durationMs)) return Promise.resolve(false);

    let flight: Promise<void>;
    try {
        flight = flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs,
        });
    } catch {
        return Promise.resolve(false);
    }

    return flight.then(
        () => isAtPlace(camera, place),
        () => false,
    );
}
