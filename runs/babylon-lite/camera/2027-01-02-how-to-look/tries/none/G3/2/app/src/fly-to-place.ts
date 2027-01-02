import { flyGeospatialCameraToAsync, normalizeRadians } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/**
 * Tolerance for "the camera is at the place", in radians for angles and as a
 * fraction of the planet radius for distances. The flight driver writes the exact
 * target pose on its final frame, so the real error is floating-point noise far
 * below this. An interrupted flight is still well away from the target
 * (unless it was cancelled within the last fraction of a millisecond of its run).
 */
const RELATIVE_TOLERANCE = 1e-9;

function hasArrived(camera: GeospatialCamera, place: Place): boolean {
    const distanceTolerance = RELATIVE_TOLERANCE * camera.limits.planetRadius;
    const { center } = camera;
    return (
        Math.abs(normalizeRadians(camera.yaw - place.yaw)) <= RELATIVE_TOLERANCE &&
        Math.abs(normalizeRadians(camera.pitch - place.pitch)) <= RELATIVE_TOLERANCE &&
        Math.abs(camera.radius - place.radius) <= distanceTolerance &&
        Math.hypot(center.x - place.center.x, center.y - place.center.y, center.z - place.center.z) <= distanceTolerance
    );
}

/**
 * Fly the camera smoothly to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera is at `place` when the flight ends, and `false` if the flight was
 * stopped before reaching it (another fly-to, or user input, cancelled it). Never rejects.
 *
 * The library's flight promise resolves the same way for arrival and cancellation, so arrival is
 * decided from the camera's pose once the flight has ended.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    // A non-finite duration would never reach g = 1 in the library's driver, so the flight would never end.
    const duration = Number.isFinite(durationMs) ? Math.max(1, durationMs) : 1;
    let flight: Promise<void>;
    try {
        flight = flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: place.center,
            durationMs: duration,
        });
    } catch {
        return Promise.resolve(false);
    }
    return flight.then(
        () => {
            try {
                return hasArrived(camera, place);
            } catch {
                return false;
            }
        },
        () => false,
    );
}
