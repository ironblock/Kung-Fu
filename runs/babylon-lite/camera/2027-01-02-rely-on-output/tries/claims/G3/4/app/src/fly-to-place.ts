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

/** Tolerance for "the camera is at the place" checks: radians for angles, relative for lengths. */
const ANGLE_TOLERANCE = 1e-6;
const RELATIVE_TOLERANCE = 1e-6;

/** Smallest absolute difference between two angles, in radians. */
function angleDelta(a: number, b: number): number {
    return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

/**
 * True when the camera's orientation matches `place`. The library clamps and wraps
 * yaw/pitch/radius and may move the centre, so a flight that was interrupted is
 * detected by comparing the camera's actual state with the target.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const c = place.center;
    const scale = Math.max(1, place.radius, Math.hypot(c.x, c.y, c.z));
    const tol = RELATIVE_TOLERANCE * scale;

    const cc = camera.center;
    const centerDistance = Math.hypot(cc.x - c.x, cc.y - c.y, cc.z - c.z);

    return (
        angleDelta(camera.yaw, place.yaw) <= ANGLE_TOLERANCE &&
        angleDelta(camera.pitch, place.pitch) <= ANGLE_TOLERANCE &&
        Math.abs(camera.radius - place.radius) <= tol &&
        centerDistance <= tol
    );
}

/**
 * Smoothly flies `camera` to `place` over about `durationMs`, driven by the scene's
 * render loop. Resolves `true` if the camera arrived at the place, and `false` if the
 * flight was stopped first (another fly-to, user input, or the scene being disposed).
 * Never rejects.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
        let settled = false;
        let unhookDispose: () => void = () => {};

        const settle = (arrived: boolean) => {
            if (settled) return;
            settled = true;
            unhookDispose();
            resolve(arrived);
        };

        // The library leaves a flight pending if the scene is disposed mid-flight,
        // so settle on disposal ourselves. The camera has not reached the place then.
        unhookDispose = onSceneDispose(scene, () => settle(false));

        flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs,
        }).then(
            // The flight's promise settles at its end, or early when a newer flight or user
            // input stops it. Check where the camera actually is.
            () => settle(isAtPlace(camera, place)),
            () => settle(false),
        );
    });
}
