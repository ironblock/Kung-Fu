import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/**
 * The library settles a fly's promise both when the camera reaches the target and when the
 * flight is cut short, so the promise alone cannot say which happened. The library stops a
 * flight by calling `camera._cancelFly` (from a newer flight, or from input through
 * `attachGeospatialControls`). That hook is not in the public types, so it is reached through
 * this cast. The library version is pinned at 1.39.0.
 */
type CancelHook = () => void;
type CameraWithCancelHook = GeospatialCamera & { _cancelFly?: CancelHook };

/**
 * Fly `camera` to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the flight reached the place, `false` if it was stopped first (by a newer
 * flight from anywhere in the app, or by user input on the camera). Never rejects.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    const cam = camera as CameraWithCancelHook;
    let interrupted = false;

    // The library treats durationMs < 1 as 1 ms, but NaN or Infinity would make the flight
    // never finish. Fall back to 1 ms for those values.
    const duration = Number.isFinite(durationMs) ? durationMs : 1;

    let flight: Promise<void>;
    try {
        flight = flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs: duration,
        });
    } catch {
        return Promise.resolve(false);
    }

    // The library has just registered its own cancel for this flight. Wrap it so that any call
    // to it (a newer flight, or input) is recorded as an interruption, then forward to it.
    // The library's normal completion does not go through this hook.
    const libraryCancel = cam._cancelFly;
    const hook: CancelHook = () => {
        interrupted = true;
        libraryCancel?.();
    };
    cam._cancelFly = hook;

    return flight.then(
        () => {
            if (cam._cancelFly === hook) cam._cancelFly = undefined;
            return !interrupted;
        },
        () => {
            if (cam._cancelFly === hook) cam._cancelFly = undefined;
            return false;
        },
    );
}
