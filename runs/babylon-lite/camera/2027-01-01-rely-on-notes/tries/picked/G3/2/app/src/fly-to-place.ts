import { runFrameInterpolation, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

type Vec3 = { x: number; y: number; z: number };

/**
 * The library's fly-to and its camera controls (mouse, wheel, keyboard, touch) stop a running
 * flight by calling `camera._cancelFly()`. That hook is not in the public typings, so it is
 * reached through this type. Pinned to Babylon Lite 1.39.0.
 */
interface CancellableCamera {
    _cancelFly?: () => void;
}

const TWO_PI = Math.PI * 2;

/** Wrap an angle to [-π, π), as the library does. */
function normalizeRadians(angle: number): number {
    return angle - TWO_PI * Math.floor((angle + Math.PI) / TWO_PI);
}

/** Cubic ease-in-out, the same curve the library's fly-to uses. */
function easeInOut(g: number): number {
    if (g >= 0.5) {
        const f = 2 * (1 - g);
        return (1 - f * f * f) * 0.5 + 0.5;
    }
    const f = 2 * g;
    return f * f * f * 0.5;
}

/** Great-circle interpolation of two ECEF points, with the magnitude lerped. Writes into `out`. */
function slerpEcef(a: Vec3, b: Vec3, t: number, out: Vec3): void {
    const la = Math.hypot(a.x, a.y, a.z) || 1;
    const lb = Math.hypot(b.x, b.y, b.z) || 1;
    const ax = a.x / la;
    const ay = a.y / la;
    const az = a.z / la;
    const bx = b.x / lb;
    const by = b.y / lb;
    const bz = b.z / lb;
    let dot = ax * bx + ay * by + az * bz;
    dot = dot < -1 ? -1 : dot > 1 ? 1 : dot;
    const theta = Math.acos(dot) * t;
    let rx = bx - ax * dot;
    let ry = by - ay * dot;
    let rz = bz - az * dot;
    const rlen = Math.hypot(rx, ry, rz);
    if (rlen > 1e-9) {
        rx /= rlen;
        ry /= rlen;
        rz /= rlen;
    }
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    const len = la + (lb - la) * t;
    out.x = (ax * ct + rx * st) * len;
    out.y = (ay * ct + ry * st) * len;
    out.z = (az * ct + rz * st) * len;
}

/**
 * Fly the camera smoothly to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` only when the flight ran to its end and the camera is at `place`. Resolves
 * `false` if the flight was stopped first: by another call to this function, by a library
 * `flyGeospatialCameraToAsync`, or by user input through `attachGeospatialControls`.
 * It never rejects.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    const hooks = camera as GeospatialCamera & CancellableCamera;

    // Stop any flight already running, whoever started it. Its promise resolves `false`.
    hooks._cancelFly?.();

    const durationSec = (Number.isFinite(durationMs) ? Math.max(1, durationMs) : 1000) / 1000;

    const yaw0 = camera.yaw;
    const pitch0 = camera.pitch;
    const radius0 = camera.radius;
    const center0: Vec3 = { x: camera.center.x, y: camera.center.y, z: camera.center.z };

    // Shortest angular path for yaw, as the library does.
    const yawEnd = yaw0 + normalizeRadians(normalizeRadians(place.yaw) - yaw0);
    const pitchEnd = normalizeRadians(place.pitch);
    const radiusEnd = place.radius;
    const centerEnd: Vec3 = { x: place.center.x, y: place.center.y, z: place.center.z };
    const centerNow: Vec3 = { x: 0, y: 0, z: 0 };

    const controller = new AbortController();

    const release = (): void => {
        if (hooks._cancelFly === cancel) hooks._cancelFly = undefined;
    };
    const cancel = (): void => {
        release();
        controller.abort();
    };
    hooks._cancelFly = cancel;

    let elapsedSec = 0;
    const step = (deltaSeconds: number): boolean => {
        elapsedSec += deltaSeconds;
        const g = Math.min(1, elapsedSec / durationSec);
        if (g < 1) {
            const e = easeInOut(g);
            slerpEcef(center0, centerEnd, e, centerNow);
            setGeospatialOrientation(camera, {
                yaw: yaw0 + (yawEnd - yaw0) * e,
                pitch: pitch0 + (pitchEnd - pitch0) * e,
                radius: radius0 + (radiusEnd - radius0) * e,
                center: { x: centerNow.x, y: centerNow.y, z: centerNow.z },
            });
            return true;
        }
        // Last frame: land exactly on the place.
        setGeospatialOrientation(camera, {
            yaw: yawEnd,
            pitch: pitchEnd,
            radius: radiusEnd,
            center: { x: centerEnd.x, y: centerEnd.y, z: centerEnd.z },
        });
        release();
        return false;
    };

    return runFrameInterpolation(scene, step, controller.signal).then(
        () => true,
        () => {
            // Aborted (stopped early) or the step threw. Either way the flight did not arrive.
            release();
            return false;
        },
    );
}
