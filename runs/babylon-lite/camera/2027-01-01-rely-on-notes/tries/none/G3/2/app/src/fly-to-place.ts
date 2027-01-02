import { clampCenterFromPoles, flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/** Default flight length, matching the library's own default for `flyGeospatialCameraToAsync`. */
const DEFAULT_DURATION_MS = 1000;

/** Angular tolerance (radians) for yaw and pitch at arrival. */
const ANGLE_EPSILON = 1e-9;

/**
 * Length tolerance at arrival, as a fraction of the planet radius. The library's
 * spherical interpolation of the centre loses a little precision on short moves
 * (up to roughly 2.5e-8 of the planet radius), so this is set above that.
 */
const LENGTH_EPSILON_SCALE = 1e-7;

const TWO_PI = Math.PI * 2;

/** Wrap an angle difference into [-π, π). */
function wrapAngle(angle: number): number {
    return angle - TWO_PI * Math.floor((angle + Math.PI) / TWO_PI);
}

/**
 * Whether the camera is at `place` (after the limits and pole clamping the camera
 * applies). The library's fly-to promise resolves both on completion and on
 * cancellation, so the only way to tell them apart is to check where the camera ended up.
 */
function cameraIsAtPlace(camera: GeospatialCamera, place: Place): boolean {
    const lengthTol = LENGTH_EPSILON_SCALE * camera.limits.planetRadius;

    const yawOk = Math.abs(wrapAngle(camera.yaw - place.yaw)) <= ANGLE_EPSILON;
    const pitchOk = Math.abs(wrapAngle(camera.pitch - place.pitch)) <= ANGLE_EPSILON;
    const radiusOk = Math.abs(camera.radius - place.radius) <= lengthTol;

    // The camera clamps its centre away from the poles, so compare against the clamped point.
    const expected = clampCenterFromPoles({ x: place.center.x, y: place.center.y, z: place.center.z });
    const c = camera.center;
    const centerOk = Math.hypot(c.x - expected.x, c.y - expected.y, c.z - expected.z) <= lengthTol;

    return yawOk && pitchOk && radiusOk && centerOk;
}

/** Bookkeeping for one flight, so a later `flyToPlace` on the same camera can mark it as stopped. */
interface Flight {
    superseded: boolean;
    settled: boolean;
}

/** The most recent `flyToPlace` flight on each camera. */
const latestFlight = new WeakMap<GeospatialCamera, Flight>();

/**
 * Fly the camera smoothly to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera is at the place when the flight ends, and `false` if the
 * flight was stopped before it got there (another fly-to started on this camera, from
 * this function or elsewhere, or the flight was cancelled by user input). Never rejects.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    const previous = latestFlight.get(camera);
    if (previous && !previous.settled) previous.superseded = true;

    const flight: Flight = { superseded: false, settled: false };
    latestFlight.set(camera, flight);

    try {
        // Non-finite durations would make the library's flight never finish, so fall back to its default.
        const duration = Number.isFinite(durationMs) ? Math.max(1, durationMs) : DEFAULT_DURATION_MS;

        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs: duration,
        });

        return !flight.superseded && cameraIsAtPlace(camera, place);
    } catch {
        return false;
    } finally {
        flight.settled = true;
        if (latestFlight.get(camera) === flight) latestFlight.delete(camera);
    }
}
