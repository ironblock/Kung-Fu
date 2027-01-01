import { flyGeospatialCameraToAsync, onSceneDispose } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/**
 * Internal fields of Babylon Lite 1.39.0 that the fly-to protocol relies on. They are not in
 * the public typings, so they are declared here.
 *
 * - `camera._cancelFly` is the "stop the running flight" hook. `flyGeospatialCameraToAsync`
 *   calls it before it starts a new flight, and `attachGeospatialControls` calls it on user
 *   input. The flight clears it when it completes.
 * - `scene._beforeRender` is the per-frame callback list. The flight's per-frame driver is in
 *   it while the flight runs, and the driver removes itself when the flight ends for any reason.
 * - `scene._z` is set once `disposeScene` has run.
 */
interface FlyCamera {
    _cancelFly?: () => void;
}
interface FlyScene {
    _beforeRender: Array<(deltaMs: number) => void>;
    _z?: boolean;
}

/**
 * Fly `camera` to `place` over about `durationMs`, driven by the scene's render loop (this
 * uses the library's `flyGeospatialCameraToAsync`, with its default ease-in-out).
 *
 * Resolves `true` once the flight has run to its end and the camera is at `place`. Resolves
 * `false` if the flight was stopped first: another fly-to started (from here, from a
 * double-click in the geospatial controls, or from any other `flyGeospatialCameraToAsync`
 * call), user input through the geospatial controls interrupted it, something else called
 * `camera._cancelFly()`, or the scene was disposed. Never rejects.
 *
 * Why this is needed: the library's promise resolves the same way whether the flight
 * completed or was interrupted, so the two cases can't be told apart from the promise alone.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
        const cam = camera as GeospatialCamera & FlyCamera;
        const internals = scene as SceneContext & FlyScene;

        let settled = false;
        let stopDisposeWatch: (() => void) | undefined;
        let ourCancel: (() => void) | undefined;

        const settle = (arrived: boolean): void => {
            if (settled) return;
            settled = true;
            stopDisposeWatch?.();
            // The library only clears `_cancelFly` when it still holds its own function, so
            // it won't clear ours. Remove it here unless a newer flight has replaced it.
            if (ourCancel && cam._cancelFly === ourCancel) cam._cancelFly = undefined;
            resolve(arrived);
        };

        try {
            // A disposed scene has no render loop, so the flight would never end.
            if (internals._z) {
                settle(false);
                return;
            }

            const frameCallbacks = internals._beforeRender;
            const flight = flyGeospatialCameraToAsync(camera, scene, {
                yaw: place.yaw,
                pitch: place.pitch,
                radius: place.radius,
                center: { x: place.center.x, y: place.center.y, z: place.center.z },
                // NaN would make the library's flight never finish.
                durationMs: Number.isNaN(durationMs) ? 0 : durationMs,
            });

            // `flyGeospatialCameraToAsync` does its setup synchronously. Right now
            // `_cancelFly` is this flight's `finish` function, and its per-frame driver was the
            // last callback added to the render list.
            const finish = cam._cancelFly;
            const driver = frameCallbacks[frameCallbacks.length - 1];
            if (typeof finish !== "function" || typeof driver !== "function") {
                // Not the 1.39.0 internals this code expects. We can't tell arrival from
                // interruption, so say "not arrived" rather than open the panel by mistake.
                flight.then(() => settle(false), () => settle(false));
                return;
            }

            let interrupted = false;
            ourCancel = () => {
                // If the driver is still registered, the flight hasn't finished yet, so this
                // call stops it early. If the driver is gone, the flight already completed in
                // this frame and this is a late call (for example, a new fly-to starting
                // before our promise callback ran). That must not turn the result into false.
                if (frameCallbacks.includes(driver)) interrupted = true;
                if (cam._cancelFly === ourCancel) cam._cancelFly = undefined;
                finish();
            };
            cam._cancelFly = ourCancel;

            // `disposeScene` clears the render list without resolving the library's promise.
            stopDisposeWatch = onSceneDispose(scene, () => {
                interrupted = true;
                finish();
                settle(false);
            });

            flight.then(
                () => settle(!interrupted),
                () => settle(false),
            );
        } catch {
            settle(false);
        }
    });
}
