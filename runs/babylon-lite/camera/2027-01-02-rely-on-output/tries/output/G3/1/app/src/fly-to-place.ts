import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/*
 * Private library hooks (Babylon Lite 1.39.0; not in the public types):
 * - `camera._cancelFly`: the running flight's finish callback. A new flight calls it,
 *   and so does user input, to stop the flight. Both paths resolve the flight's promise
 *   with no value, so the promise alone cannot tell "arrived" from "stopped".
 * - `scene._beforeRender`: the per-frame callbacks. A flight's driver is in this list
 *   only while the flight runs; its finish callback removes it.
 */
interface CameraFlightHooks {
    _cancelFly?: () => void;
}
interface SceneRenderHooks {
    _beforeRender: Array<(deltaMs: number) => void>;
}

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera reached `place`, and `false` if the flight was stopped
 * first (by another fly-to, from this function or elsewhere, or by user input). Never rejects.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    const cameraHooks = camera as GeospatialCamera & CameraFlightHooks;
    const renderHooks = scene as unknown as SceneRenderHooks;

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
        return Promise.resolve(false);
    }

    // The library's Promise executor ran synchronously, so this flight's driver is the
    // last callback registered and its finish callback is now `_cancelFly`.
    const driver = renderHooks._beforeRender[renderHooks._beforeRender.length - 1];
    const libraryFinish = cameraHooks._cancelFly;

    let interrupted = false;
    const interruptible = (): void => {
        // Only a running flight (driver still registered) counts as interrupted. After normal
        // completion the driver is gone, so a late call cannot turn an arrival into `false`.
        if (renderHooks._beforeRender.includes(driver)) interrupted = true;
        libraryFinish?.();
    };
    cameraHooks._cancelFly = interruptible;

    return flight.then(
        () => {
            if (cameraHooks._cancelFly === interruptible) cameraHooks._cancelFly = undefined;
            return !interrupted;
        },
        () => false,
    );
}
