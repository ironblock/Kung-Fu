import {
    flyGeospatialCameraToAsync,
    onSceneDispose,
    type GeospatialCamera,
    type SceneContext,
} from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/** Tolerance for angles, in radians. */
const ANGLE_EPSILON = 1e-9;
/** Relative tolerance for radius and ECEF centre components. */
const RELATIVE_EPSILON = 1e-9;

/** Smallest absolute difference between two angles, taking wrap-around into account. */
function angleDistance(a: number, b: number): number {
    const TWO_PI = 2 * Math.PI;
    let d = (a - b) % TWO_PI;
    if (d > Math.PI) d -= TWO_PI;
    if (d < -Math.PI) d += TWO_PI;
    return Math.abs(d);
}

function nearly(actual: number, expected: number): boolean {
    return Math.abs(actual - expected) <= RELATIVE_EPSILON * Math.max(1, Math.abs(expected));
}

function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    return (
        angleDistance(camera.yaw, place.yaw) <= ANGLE_EPSILON &&
        angleDistance(camera.pitch, place.pitch) <= ANGLE_EPSILON &&
        nearly(camera.radius, place.radius) &&
        nearly(camera.center.x, place.center.x) &&
        nearly(camera.center.y, place.center.y) &&
        nearly(camera.center.z, place.center.z)
    );
}

/**
 * Smoothly flies the camera to `place` over `durationMs`.
 *
 * The library's flight promise resolves whenever the flight ends, including when it is
 * interrupted by a newer flight or by user input, so it cannot tell us whether we arrived.
 * Instead, once it settles, the camera's actual state is compared with the target.
 *
 * Resolves `true` if the camera is at the place, `false` otherwise. Never rejects.
 * If the scene is disposed mid-flight, resolves `false` rather than waiting on a flight
 * that will never advance.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
        let settled = false;
        let unsubscribeDispose: (() => void) | undefined;

        const settle = (): void => {
            if (settled) return;
            settled = true;
            unsubscribeDispose?.();
            let arrived = false;
            try {
                arrived = isAtPlace(camera, place);
            } catch {
                arrived = false;
            }
            resolve(arrived);
        };

        unsubscribeDispose = onSceneDispose(scene, settle);

        try {
            flyGeospatialCameraToAsync(camera, scene, {
                yaw: place.yaw,
                pitch: place.pitch,
                radius: place.radius,
                center: { x: place.center.x, y: place.center.y, z: place.center.z },
                durationMs,
            }).then(settle, settle);
        } catch {
            settle();
        }
    });
}
