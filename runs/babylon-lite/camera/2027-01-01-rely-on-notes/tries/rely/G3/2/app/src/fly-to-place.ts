import { flyGeospatialCameraToAsync, getEffectivePitchMax } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext, Vec3 } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

const TWO_PI = Math.PI * 2;
/** Angular tolerance (radians) for yaw and pitch. The final flight frame writes the exact target, so this only absorbs rounding. */
const ANGLE_TOLERANCE = 1e-9;
/**
 * Length tolerance, relative to the planet radius (~0.6 m on Earth). Large enough to absorb
 * the slerp rounding near the target, small enough that a flight stopped a few frames early
 * (which is still many metres away for a typical flight) is reported as not arrived.
 */
const LENGTH_TOLERANCE_SCALE = 1e-7;
/** Same constant the library uses to keep the centre off the poles. */
const POLE_SINE_LIMIT = 0.998749218;

/** Wrap an angle to [-π, π). */
function wrapAngle(angle: number): number {
    return angle - TWO_PI * Math.floor((angle + Math.PI) / TWO_PI);
}

function clamp(v: number, min: number, max: number): number {
    return v < min ? min : v > max ? max : v;
}

/** The centre the camera actually stores for a requested centre (pole clamp, as the library applies it). */
function storedCenter(c: Vec3): Vec3 {
    const mag = Math.hypot(c.x, c.y, c.z);
    if (mag <= 0.001) return { x: c.x, y: c.y, z: c.z };
    const sinLat = c.z / mag;
    if (Math.abs(sinLat) <= POLE_SINE_LIMIT) return { x: c.x, y: c.y, z: c.z };
    const sin = clamp(sinLat, -POLE_SINE_LIMIT, POLE_SINE_LIMIT);
    const cosLat = Math.sqrt(1 - sin * sin);
    const lon = Math.atan2(c.y, c.x);
    return { x: mag * Math.cos(lon) * cosLat, y: mag * Math.sin(lon) * cosLat, z: mag * sin };
}

/**
 * True if the camera is at `place` now. The flight promise carries no result, and it resolves
 * both on arrival and on interruption, so the camera's state is the only way to tell them apart.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const limits = camera.limits;
    const radius = clamp(place.radius, limits.radiusMin, limits.radiusMax);
    const yaw = clamp(wrapAngle(place.yaw), limits.yawMin, limits.yawMax);
    const pitch = clamp(wrapAngle(place.pitch), limits.pitchMin, getEffectivePitchMax(limits, radius));
    const center = storedCenter(place.center);
    const lengthTol = LENGTH_TOLERANCE_SCALE * limits.planetRadius;

    const centerErr = Math.hypot(
        camera.center.x - center.x,
        camera.center.y - center.y,
        camera.center.z - center.z,
    );
    return (
        Math.abs(wrapAngle(camera.yaw - yaw)) <= ANGLE_TOLERANCE &&
        Math.abs(camera.pitch - pitch) <= ANGLE_TOLERANCE &&
        Math.abs(camera.radius - radius) <= lengthTol &&
        centerErr <= lengthTol
    );
}

/**
 * Fly the camera smoothly to `place` over about `durationMs`, driven by the scene's render loop.
 * Resolves `true` if the camera is at `place` when the flight ends, and `false` if the flight was
 * stopped before it got there (by another fly-to, or by user input). Never rejects.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    // A non-finite duration would leave the library's flight running forever.
    const duration = Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 1000;
    try {
        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs: duration,
        });
        return isAtPlace(camera, place);
    } catch {
        return false;
    }
}
