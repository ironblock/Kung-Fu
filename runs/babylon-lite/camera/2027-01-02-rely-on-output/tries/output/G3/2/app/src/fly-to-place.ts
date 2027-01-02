import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/**
 * Pinned to @babylonjs/lite 1.39.0. The library keeps the active flight's
 * cancel function in `camera._cancelFly`. It is not in the public typings.
 * Every interruption calls it: a new flight (from any code path) and user
 * input in `attachGeospatialControls`. A completed flight never calls it.
 */
type FlightCamera = GeospatialCamera & { _cancelFly?: (() => void) | undefined };

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the flight ran to completion, `false` if it was stopped
 * before that (another fly-to started, or user input interrupted it). Never rejects.
 *
 * The library's own promise resolves the same way in both cases, so the result is
 * taken from a wrapper around `camera._cancelFly` that records interruptions.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    const cam = camera as FlightCamera;
    let interrupted = false;

    let flight: Promise<void>;
    try {
        flight = flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs,
        });
    } catch {
        // The flight never started, so the camera did not reach the place.
        return Promise.resolve(false);
    }

    // The library sets `_cancelFly` to this flight's finish() synchronously, before returning.
    const finishFlight = cam._cancelFly;
    const cancelWrapper = (): void => {
        interrupted = true;
        finishFlight?.();
    };
    cam._cancelFly = cancelWrapper;

    return flight.then(() => {
        // On completion the library only clears `_cancelFly` when it still equals its own
        // finish(). Our wrapper is still installed, so clear it here.
        if (cam._cancelFly === cancelWrapper) cam._cancelFly = undefined;
        return !interrupted;
    });
}
