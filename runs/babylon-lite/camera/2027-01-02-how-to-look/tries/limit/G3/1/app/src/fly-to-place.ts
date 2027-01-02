import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

const TWO_PI = 2 * Math.PI;

/** Tolerance for yaw and pitch, in radians. The library's final step is exact to ~1e-15. */
const ANGLE_TOLERANCE = 1e-9;

/** Relative tolerance for radius. */
const RADIUS_REL_TOLERANCE = 1e-9;

/**
 * Relative tolerance for the centre, as a fraction of the planet radius. The library moves the
 * centre with acos(), which is only accurate to about 1.5e-8 rad near 0 and π. That is a few
 * tenths of a metre on an Earth-sized planet, so 1e-6 of the radius leaves margin.
 */
const CENTER_REL_TOLERANCE = 1e-6;

/** Wraps an angle to [-π, π) and returns its distance from zero, so yaw 3.1 and -3.1 are close. */
function angularGap(a: number, b: number): number {
    const d = a - b;
    return Math.abs(d - TWO_PI * Math.floor((d + Math.PI) / TWO_PI));
}

/**
 * True if the camera's current pose matches `place`. The library's fly promise resolves both on
 * arrival and on interruption, so the pose is the only reliable signal of which one happened.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const c = camera.center;
    const t = place.center;
    const centerError = Math.hypot(c.x - t.x, c.y - t.y, c.z - t.z);
    return (
        angularGap(camera.yaw, place.yaw) <= ANGLE_TOLERANCE &&
        angularGap(camera.pitch, place.pitch) <= ANGLE_TOLERANCE &&
        Math.abs(camera.radius - place.radius) <= RADIUS_REL_TOLERANCE * Math.max(1, Math.abs(place.radius)) &&
        centerError <= CENTER_REL_TOLERANCE * camera.limits.planetRadius
    );
}

/**
 * Flies `camera` smoothly to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera reached the place, and `false` if the flight was stopped before
 * that, for example by another fly-to or by user input. Never rejects.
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
            // The library treats durations below 1 ms as 1 ms, but passes NaN and Infinity
            // through, and those would never finish. Fall back to 1 ms for them.
            durationMs: Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 1,
        });
    } catch {
        return false;
    }
    return isAtPlace(camera, place);
}
