import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

const TWO_PI = Math.PI * 2;
/** Angular tolerance (radians) for yaw and pitch after the flight's final frame. */
const ANGLE_EPS = 1e-9;
/** Relative tolerance for radius. */
const RADIUS_REL_EPS = 1e-9;
/**
 * Relative tolerance for the centre, scaled by the centre's magnitude. The library's
 * slerp loses precision when the start and end centres are nearly equal, so this is
 * looser than the float error alone (about 0.6 m at Earth-radius scale).
 */
const CENTER_REL_EPS = 1e-7;

/** Smallest absolute difference between two angles, in radians. */
function angleDistance(a: number, b: number): number {
    const d = a - b;
    return Math.abs(d - TWO_PI * Math.round(d / TWO_PI));
}

/**
 * True when the camera is at `place` (within tolerance). The library resolves a flight's
 * promise both when it reaches its target and when it is interrupted, so the promise alone
 * does not say which happened. An interrupted flight leaves the camera partway along its
 * path, so comparing the camera's state with the target tells the two apart.
 */
function isAt(camera: GeospatialCamera, place: Place): boolean {
    const c = camera.center;
    const t = place.center;
    const tMag = Math.hypot(t.x, t.y, t.z);
    const centerDist = Math.hypot(c.x - t.x, c.y - t.y, c.z - t.z);
    const radiusTol = RADIUS_REL_EPS * Math.max(1, Math.abs(place.radius));

    return (
        angleDistance(camera.yaw, place.yaw) <= ANGLE_EPS &&
        angleDistance(camera.pitch, place.pitch) <= ANGLE_EPS &&
        Math.abs(camera.radius - place.radius) <= radiusTol &&
        centerDist <= CENTER_REL_EPS * Math.max(1, tMag)
    );
}

/**
 * Fly the geospatial camera to `place` over about `durationMs`, driven by the scene's render
 * loop. Resolves once the flight has ended and never rejects. Resolves `true` if the camera
 * arrived at `place`, and `false` if the flight was stopped before it got there (by another
 * fly-to, by user input, or otherwise).
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    return flyGeospatialCameraToAsync(camera, scene, {
        yaw: place.yaw,
        pitch: place.pitch,
        radius: place.radius,
        center: place.center,
        durationMs,
    }).then(
        () => isAt(camera, place),
        () => false,
    );
}
