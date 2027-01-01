import {
    getEffectivePitchMax,
    normalizeRadians,
    runFrameInterpolation,
    setGeospatialOrientation,
} from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

type Vec3 = { x: number; y: number; z: number };

interface Pose {
    yaw: number;
    pitch: number;
    radius: number;
    center: Vec3;
}

/** The library's flight code keeps a cancel hook on the camera as `_cancelFly` (not in the typings). */
type WithCancelHook = GeospatialCamera & { _cancelFly?: () => void };

/** The flight currently running for each camera, so that a newer flight from this function stops it. */
const activeFlights = new WeakMap<GeospatialCamera, AbortController>();

/** Relative tolerance used when comparing poses. */
const EPS = 1e-9;

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera ended at `place` (after the camera's own limits are applied),
 * and `false` if the flight was stopped first: by a newer flight (from here or elsewhere), by
 * input that moved the camera, or by an error. It never rejects.
 */
export function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    return runFlight(camera, scene, place, durationMs).catch(() => false);
}

async function runFlight(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    // Stop an earlier flight from this function. Its promise resolves false.
    activeFlights.get(camera)?.abort();
    // Stop a flight started with the library's flyGeospatialCameraToAsync, as the library does
    // when one flight replaces another. Without this, that flight would keep moving the camera.
    (camera as WithCancelHook)._cancelFly?.();

    const controller = new AbortController();
    activeFlights.set(camera, controller);

    const start = readPose(camera);
    // Shortest yaw path, as the library takes it.
    const target: Pose = {
        yaw: start.yaw + normalizeRadians(place.yaw - start.yaw),
        pitch: normalizeRadians(place.pitch),
        radius: place.radius,
        center: { x: place.center.x, y: place.center.y, z: place.center.z },
    };
    const expected = expectedArrivalPose(camera, place);
    const duration = Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 0;

    const scratchCenter: Vec3 = { x: 0, y: 0, z: 0 };
    // The pose as read back after our last write. A different reading means another writer moved the camera.
    let last = start;
    let elapsedMs = 0;
    let arrived = false;

    const step = (deltaSeconds: number): boolean => {
        if (!samePose(readPose(camera), last)) return false; // Moved by someone else: stopped, not arrived.

        elapsedMs += deltaSeconds * 1000;
        const g = duration === 0 ? 1 : Math.min(1, elapsedMs / duration);

        if (g >= 1) {
            setGeospatialOrientation(camera, target);
            arrived = samePose(readPose(camera), expected);
            return false;
        }

        const e = easeInOut(g);
        slerpEcef(start.center, target.center, e, scratchCenter);
        setGeospatialOrientation(camera, {
            yaw: start.yaw + (target.yaw - start.yaw) * e,
            pitch: start.pitch + (target.pitch - start.pitch) * e,
            radius: start.radius + (target.radius - start.radius) * e,
            center: scratchCenter,
        });
        last = readPose(camera);
        return true;
    };

    try {
        await runFrameInterpolation(scene, step, controller.signal);
        return arrived;
    } finally {
        if (activeFlights.get(camera) === controller) activeFlights.delete(camera);
    }
}

function readPose(camera: GeospatialCamera): Pose {
    const c = camera.center;
    return {
        yaw: camera.yaw,
        pitch: camera.pitch,
        radius: camera.radius,
        center: { x: c.x, y: c.y, z: c.z },
    };
}

/**
 * The pose the camera ends at for `place`, with the same clamps the camera applies:
 * yaw to its yaw limits, pitch to its limits at the radius it is set with (before the radius
 * is clamped), and radius to its radius limits. The centre is not pole-clamped here, so a
 * place whose centre is near a pole never matches.
 */
function expectedArrivalPose(camera: GeospatialCamera, place: Place): Pose {
    const limits = camera.limits;
    return {
        yaw: clamp(normalizeRadians(place.yaw), limits.yawMin, limits.yawMax),
        pitch: clamp(normalizeRadians(place.pitch), limits.pitchMin, getEffectivePitchMax(limits, place.radius)),
        radius: clamp(place.radius, limits.radiusMin, limits.radiusMax),
        center: { x: place.center.x, y: place.center.y, z: place.center.z },
    };
}

function samePose(a: Pose, b: Pose): boolean {
    return (
        near(normalizeRadians(a.yaw - b.yaw), 0) &&
        near(a.pitch, b.pitch) &&
        near(a.radius, b.radius) &&
        near(a.center.x, b.center.x) &&
        near(a.center.y, b.center.y) &&
        near(a.center.z, b.center.z)
    );
}

function near(a: number, b: number): boolean {
    return Math.abs(a - b) <= EPS * Math.max(1, Math.abs(a), Math.abs(b));
}

function clamp(v: number, min: number, max: number): number {
    return v < min ? min : v > max ? max : v;
}

/** Cubic ease-in-out, the same curve the library's fly uses. */
function easeInOut(g: number): number {
    if (g >= 0.5) {
        const f = 2 * (1 - g);
        return (1 - f * f * f) * 0.5 + 0.5;
    }
    const f = 2 * g;
    return f * f * f * 0.5;
}

/** Spherical interpolation of two ECEF positions (great-circle direction, lerped magnitude). */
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
