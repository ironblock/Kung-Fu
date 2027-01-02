import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/** Pose tolerance for "the camera is at the place", in radians. Flight rounding is far below this. */
const ANGLE_TOLERANCE = 1e-9;
/** Relative tolerance on radius. */
const RADIUS_TOLERANCE = 1e-9;
/** Relative tolerance on the centre, as a fraction of the centre's distance from the planet origin. */
const CENTER_TOLERANCE = 1e-7;

const TWO_PI = Math.PI * 2;

/** Smallest absolute difference between two angles, in radians. */
function angleDelta(a: number, b: number): number {
    const d = a - b;
    return Math.abs(d - TWO_PI * Math.round(d / TWO_PI));
}

/**
 * The library's fly promise resolves the same way whether the flight reached its
 * target or was interrupted, so arrival is decided from the camera's pose instead.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const c = camera.center;
    const centerScale = Math.hypot(place.center.x, place.center.y, place.center.z) || 1;
    const centerError = Math.hypot(c.x - place.center.x, c.y - place.center.y, c.z - place.center.z);
    return (
        angleDelta(camera.yaw, place.yaw) <= ANGLE_TOLERANCE &&
        angleDelta(camera.pitch, place.pitch) <= ANGLE_TOLERANCE &&
        Math.abs(camera.radius - place.radius) <= RADIUS_TOLERANCE * Math.max(1, Math.abs(place.radius)) &&
        centerError <= CENTER_TOLERANCE * centerScale
    );
}

/**
 * Fly the geospatial camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera arrived at `place`, and `false` if the flight was stopped before
 * it got there (for example by another fly-to, from this function or anywhere else, or by user
 * input). Never rejects; an unexpected error is logged and resolves `false`.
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
    } catch (err) {
        console.error("flyToPlace: flight failed", err);
        return false;
    }
    return isAtPlace(camera, place);
}
