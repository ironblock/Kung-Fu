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

const TWO_PI = Math.PI * 2;
/** Absolute tolerance for angles, in radians. */
const ANGLE_TOLERANCE = 1e-6;
/** Relative tolerance for radius and centre (ECEF) distances. */
const RELATIVE_TOLERANCE = 1e-6;

/** Signed shortest difference `a - b`, in [-π, π). */
function angleDiff(a: number, b: number): number {
    return ((((a - b) % TWO_PI) + 3 * Math.PI) % TWO_PI) - Math.PI;
}

/**
 * True when the camera's current state matches `place`. The fly promise carries
 * no outcome, so arrival is read from the camera itself: a completed flight ends
 * with exactly the target values, while an interrupted one stops short of them.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const c = camera.center;
    const t = place.center;
    const centerScale = Math.max(1, Math.hypot(t.x, t.y, t.z));
    const centerDistance = Math.hypot(c.x - t.x, c.y - t.y, c.z - t.z);
    const radiusScale = Math.max(1, Math.abs(place.radius));

    return (
        Math.abs(angleDiff(camera.yaw, place.yaw)) <= ANGLE_TOLERANCE &&
        Math.abs(angleDiff(camera.pitch, place.pitch)) <= ANGLE_TOLERANCE &&
        Math.abs(camera.radius - place.radius) <= RELATIVE_TOLERANCE * radiusScale &&
        centerDistance <= RELATIVE_TOLERANCE * centerScale
    );
}

/**
 * Smoothly fly `camera` to `place` over about `durationMs`, driven by the scene's
 * render loop.
 *
 * Resolves `true` if the camera arrived at `place`, and `false` if the flight was
 * stopped before it got there (another fly-to started, user input interrupted it,
 * or the scene was disposed). Never rejects.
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

        const settle = (arrived: boolean) => {
            if (settled) return;
            settled = true;
            unsubscribeDispose?.();
            resolve(arrived);
        };

        // The library's flight promise stays pending if the scene is disposed
        // mid-flight, so settle here instead.
        unsubscribeDispose = onSceneDispose(scene, () => settle(false));

        flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs,
        }).then(
            () => settle(isAtPlace(camera, place)),
            () => settle(false),
        );
    });
}
