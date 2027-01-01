import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/**
 * Internal fields of Babylon Lite 1.39.0 that this module relies on.
 *
 * `flyGeospatialCameraToAsync` resolves its promise both when the flight
 * completes and when it is cut short (a newer fly-to, user input through
 * `attachGeospatialControls`), so its promise alone cannot tell the two apart.
 * Every interrupter stops a flight by calling `camera._cancelFly()`, while a
 * flight that runs to the end calls its finisher directly from its per-frame
 * driver (after setting the camera to the target). We tell the cases apart by
 * putting a wrapper in `camera._cancelFly`.
 */
type FlyCamera = GeospatialCamera & { _cancelFly?: () => void };
type FlyScene = SceneContext & {
    _beforeRender: Array<(deltaMs: number) => void>;
    _disposables?: Array<() => void>;
};

/**
 * Fly `camera` to `place` over about `durationMs`, driven by `scene`'s render loop.
 *
 * Resolves `true` when the flight ran to the end (the camera is at `place`),
 * `false` when it was stopped before getting there: another fly-to started
 * (from here or anywhere else), user input through `attachGeospatialControls`
 * interrupted it, the scene was disposed, or the flight could not start.
 * Never rejects.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    const cam = camera as FlyCamera;
    const scn = scene as FlyScene;

    // NaN / negative durations would make the library's flight never end (NaN)
    // or are meaningless; treat them as "as fast as possible" (one frame).
    const duration = durationMs > 0 ? durationMs : 0;

    let flight: Promise<void>;
    let libraryFinish: (() => void) | undefined;
    let driver: ((deltaMs: number) => void) | undefined;
    try {
        flight = flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs: duration,
        });
        // The library installs the finisher in camera._cancelFly and pushes its
        // per-frame driver onto scene._beforeRender, both synchronously.
        libraryFinish = cam._cancelFly;
        const hooks = scn._beforeRender;
        driver = Array.isArray(hooks) ? hooks[hooks.length - 1] : undefined;
    } catch {
        return Promise.resolve(false);
    }

    if (typeof libraryFinish !== "function" || typeof driver !== "function") {
        // Internals are not what this module was written against. Fall back to
        // checking where the camera ended up.
        return flight.then(
            () => cameraIsAt(cam, place),
            () => false,
        );
    }

    const finish = libraryFinish;
    const flightDriver = driver;
    let interrupted = false;
    let settled = false;

    const cancel = (): void => {
        if (cam._cancelFly === cancel) cam._cancelFly = undefined;
        removeDisposable();
        // After a flight completes, its driver is no longer registered. A late
        // call (e.g. input later in the same frame, before our promise
        // callback runs) must not turn a completed flight into a stopped one.
        if (!settled && scn._beforeRender.includes(flightDriver)) interrupted = true;
        finish();
    };
    cam._cancelFly = cancel;

    // If the scene is disposed mid-flight its render hooks are dropped and the
    // library's promise would never settle; stop the flight instead.
    const disposables = Array.isArray(scn._disposables) ? scn._disposables : undefined;
    const onDispose = (): void => {
        if (!settled) cancel();
    };
    disposables?.push(onDispose);
    function removeDisposable(): void {
        if (!disposables) return;
        const i = disposables.indexOf(onDispose);
        if (i >= 0) disposables.splice(i, 1);
    }

    return flight.then(
        () => {
            settled = true;
            if (cam._cancelFly === cancel) cam._cancelFly = undefined;
            removeDisposable();
            return !interrupted;
        },
        () => {
            settled = true;
            if (cam._cancelFly === cancel) cam._cancelFly = undefined;
            removeDisposable();
            return false;
        },
    );
}

/** Fallback arrival check, used only if the library internals look different. */
function cameraIsAt(camera: GeospatialCamera, place: Place): boolean {
    const angleClose = (a: number, b: number): boolean => {
        const d = Math.atan2(Math.sin(a - b), Math.cos(a - b));
        return Math.abs(d) < 1e-6;
    };
    const scale = Math.max(1, Math.hypot(place.center.x, place.center.y, place.center.z));
    const c = camera.center;
    return (
        angleClose(camera.yaw, place.yaw) &&
        angleClose(camera.pitch, place.pitch) &&
        Math.abs(camera.radius - place.radius) <= 1e-6 * Math.max(1, Math.abs(place.radius)) &&
        Math.hypot(c.x - place.center.x, c.y - place.center.y, c.z - place.center.z) <= 1e-6 * scale
    );
}
