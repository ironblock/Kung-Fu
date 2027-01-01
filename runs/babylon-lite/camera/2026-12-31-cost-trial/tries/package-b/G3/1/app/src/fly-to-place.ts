import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place { yaw: number; pitch: number; radius: number; center: { x: number; y: number; z: number } }

/** Tolerance for yaw and pitch comparisons, in radians. */
const ANGLE_TOLERANCE = 1e-6;
/** Tolerance for radius and centre comparisons, as a fraction of the planet radius. */
const DISTANCE_TOLERANCE = 1e-6;

/** Wrap an angle difference into [-π, π) so that yaw values differing by 2π compare equal. */
function wrapAngle(angle: number): number {
    const tau = 2 * Math.PI;
    return angle - tau * Math.floor((angle + Math.PI) / tau);
}

/**
 * True when the camera's stored pose matches `place`. The camera normalises and clamps
 * what it stores, so this compares against its state rather than the requested values.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const tolerance = DISTANCE_TOLERANCE * Math.max(camera.limits.planetRadius, 1);
    const sameAngle = (a: number, b: number) => Math.abs(wrapAngle(a - b)) <= ANGLE_TOLERANCE;
    const c = camera.center;
    const p = place.center;
    return sameAngle(camera.yaw, place.yaw)
        && sameAngle(camera.pitch, place.pitch)
        && Math.abs(camera.radius - place.radius) <= tolerance
        && Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) <= tolerance;
}

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera ends up at `place`, and `false` if the flight was stopped
 * before arriving (another fly-to, or user input that cancels flights). Never rejects.
 *
 * The library's `flyGeospatialCameraToAsync` resolves in both cases without reporting
 * which one happened, so arrival is decided by comparing the camera's pose afterwards.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    // The library turns NaN or Infinity into a flight that never finishes, so treat those as instant.
    const duration = Number.isFinite(durationMs) ? durationMs : 0;
    try {
        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs: duration,
        });
        return isAtPlace(camera, place);
    } catch {
        return false;
    }
}
