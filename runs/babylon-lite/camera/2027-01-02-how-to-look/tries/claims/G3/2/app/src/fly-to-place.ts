import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/** Relative tolerance for radius and centre, and absolute tolerance (radians) for angles. */
const RELATIVE_TOL = 1e-6;
const ANGLE_TOL = 1e-6;

/** Smallest absolute difference between two angles, so wrapping is handled. */
function angularGap(a: number, b: number): number {
    return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

/** True when the camera's current state matches `place` within tolerance. */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const c = camera.center;
    const t = place.center;
    const centreGap = Math.hypot(c.x - t.x, c.y - t.y, c.z - t.z);

    return (
        angularGap(camera.yaw, place.yaw) <= ANGLE_TOL &&
        angularGap(camera.pitch, place.pitch) <= ANGLE_TOL &&
        Math.abs(camera.radius - place.radius) <= RELATIVE_TOL * place.radius &&
        centreGap <= RELATIVE_TOL * camera.limits.planetRadius
    );
}

/**
 * Smoothly flies the geospatial camera to `place` over about `durationMs`.
 *
 * Resolves `true` if the camera ends at `place`, and `false` if the flight was
 * interrupted before it got there (for example by another fly-to or by user input).
 * The library's promise does not report how a flight ended, so arrival is decided
 * by comparing the camera's state with the target once the flight settles.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    await flyGeospatialCameraToAsync(camera, scene, {
        yaw: place.yaw,
        pitch: place.pitch,
        radius: place.radius,
        center: { x: place.center.x, y: place.center.y, z: place.center.z },
        durationMs,
    });
    return isAtPlace(camera, place);
}
