import {
    clampCenterFromPoles,
    flyGeospatialCameraToAsync,
    getEffectivePitchMax,
    normalizeRadians,
    type GeospatialCamera,
    type GeospatialLimits,
    type SceneContext,
} from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/** Angular tolerance in radians for comparing the final pose with the target. */
const ANGLE_TOLERANCE = 1e-6;
/** Length tolerance as a fraction of the planet radius. */
const LENGTH_TOLERANCE = 1e-6;

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * The library's flight promise resolves both when the flight completes and when it is
 * interrupted, so it cannot tell the two apart. We therefore check the camera's pose once the
 * promise settles: a completed flight leaves the camera exactly at its (limit-clamped) target,
 * while an interrupted one leaves it partway along the path.
 *
 * Never rejects: any failure of the flight is reported as `false`.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    try {
        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: place.center,
            durationMs,
        });
    } catch {
        return false;
    }
    return isAtPlace(camera, place);
}

/** Whether the camera's current pose matches `place` after the library's own clamping. */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const limits: GeospatialLimits = camera.limits;
    const lengthTolerance = LENGTH_TOLERANCE * limits.planetRadius;

    // Mirror the clamps applied by the camera: yaw, then pitch (using the unclamped radius),
    // then radius, then the centre away from the poles.
    const yaw = clamp(normalizeRadians(place.yaw), limits.yawMin, limits.yawMax);
    const pitch = clamp(
        normalizeRadians(place.pitch),
        limits.pitchMin,
        getEffectivePitchMax(limits, place.radius),
    );
    const radius = clamp(place.radius, limits.radiusMin, limits.radiusMax);
    const center = clampCenterFromPoles({ x: place.center.x, y: place.center.y, z: place.center.z });

    const dx = camera.center.x - center.x;
    const dy = camera.center.y - center.y;
    const dz = camera.center.z - center.z;

    return (
        angleClose(camera.yaw, yaw) &&
        angleClose(camera.pitch, pitch) &&
        Math.abs(camera.radius - radius) <= lengthTolerance &&
        Math.hypot(dx, dy, dz) <= lengthTolerance
    );
}

function angleClose(a: number, b: number): boolean {
    return Math.abs(normalizeRadians(a - b)) <= ANGLE_TOLERANCE;
}

function clamp(value: number, min: number, max: number): number {
    return value < min ? min : value > max ? max : value;
}
