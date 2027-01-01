import {
    clampCenterFromPoles,
    flyGeospatialCameraToAsync,
    getEffectivePitchMax,
    normalizeRadians,
    type GeospatialCamera,
    type SceneContext,
} from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

const DEFAULT_DURATION_MS = 1000;

// The library writes the exact target on its final frame, so the camera sits within
// float noise of the target only when a flight completed. An interrupted flight stops
// at an eased intermediate state, which is far outside this tolerance.
const REL_EPS = 1e-9;

function clamp(v: number, min: number, max: number): number {
    return v < min ? min : v > max ? max : v;
}

function near(a: number, b: number, scale: number): boolean {
    return Math.abs(a - b) <= REL_EPS * Math.max(1, scale);
}

/** True if the camera's current orientation matches `place` after the library's own clamping. */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const { limits } = camera;
    // Mirror the clamps the library applies in its orientation setter, so that a place
    // which is slightly outside the limits still compares equal once the camera has arrived.
    const yaw = clamp(normalizeRadians(place.yaw), limits.yawMin, limits.yawMax);
    const pitch = clamp(normalizeRadians(place.pitch), limits.pitchMin, getEffectivePitchMax(limits, place.radius));
    const radius = clamp(place.radius, limits.radiusMin, limits.radiusMax);

    const input = { x: place.center.x, y: place.center.y, z: place.center.z };
    const target = clampCenterFromPoles({ ...input });
    const inputMag = Math.hypot(input.x, input.y, input.z);
    // A centre inside the pole-clamp zone is stored with the longitude the flight path gave it,
    // not the place's (a pole has no longitude), so only its latitude can be compared there.
    const poleClamped = !(
        near(target.x, input.x, inputMag) &&
        near(target.y, input.y, inputMag) &&
        near(target.z, input.z, inputMag)
    );
    const c = camera.center;
    const cMag = Math.hypot(c.x, c.y, c.z);
    const targetMag = Math.hypot(target.x, target.y, target.z);
    const latitudeOk = near(c.z / cMag, target.z / targetMag, 1);
    const positionOk =
        poleClamped || (near(c.x, target.x, targetMag) && near(c.y, target.y, targetMag) && near(c.z, target.z, targetMag));

    const yawOk = near(normalizeRadians(camera.yaw - yaw), 0, 1);
    const pitchOk = near(normalizeRadians(camera.pitch - pitch), 0, 1);
    const radiusOk = near(camera.radius, radius, radius);

    return yawOk && pitchOk && radiusOk && latitudeOk && positionOk;
}

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera reached the place, and `false` if the flight was stopped
 * before that (another fly-to, from this function or elsewhere, or user input). Never rejects.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    try {
        // The library's flight runs for at least 1 ms; a non-finite duration would never
        // finish, so fall back to the default.
        const duration = Number.isFinite(durationMs) ? durationMs : DEFAULT_DURATION_MS;

        // Starting a flight cancels any flight already running on this camera, whichever
        // code started it. The cancelled flight's promise then resolves, and its check below
        // sees a mid-flight camera and returns false.
        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs: duration,
        });

        // The promise resolves on completion and on cancellation alike, so decide from the state.
        return isAtPlace(camera, place);
    } catch {
        return false;
    }
}
