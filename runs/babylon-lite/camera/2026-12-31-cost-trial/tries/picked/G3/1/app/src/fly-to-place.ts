import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

interface Pose {
    yaw: number;
    pitch: number;
    radius: number;
    center: { x: number; y: number; z: number };
}

/**
 * Share of a component's total travel that may still be left unflown when the
 * flight ends and still count as arrived. The library's easing is nearly flat at
 * its end, so a flight cut in its last fraction of a percent looks arrived.
 */
const RELATIVE_TOLERANCE = 1e-6;
/** Absolute slack for angles (radians), to absorb floating-point noise. */
const ANGLE_SLACK = 1e-9;
/** Absolute slack for the centre, as a fraction of the planet radius. */
const PLANET_SLACK = 1e-7;

const TWO_PI = 2 * Math.PI;

/** Signed shortest difference `to - from`, wrapped into [-π, π]. */
function angleDelta(from: number, to: number): number {
    const d = to - from;
    return d - TWO_PI * Math.round(d / TWO_PI);
}

function capturePose(camera: GeospatialCamera): Pose {
    return {
        yaw: camera.yaw,
        pitch: camera.pitch,
        radius: camera.radius,
        center: { x: camera.center.x, y: camera.center.y, z: camera.center.z },
    };
}

function distance(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Whether the camera now sits at `place`. The library's flight resolves both when
 * it finishes and when it is cut short, so the pose is the only evidence. Each
 * component must be within a small fraction of how far it had to travel.
 */
function hasArrived(camera: GeospatialCamera, start: Pose, place: Place): boolean {
    const yawLeft = Math.abs(angleDelta(camera.yaw, place.yaw));
    const yawTravel = Math.abs(angleDelta(start.yaw, place.yaw));
    if (yawLeft > RELATIVE_TOLERANCE * yawTravel + ANGLE_SLACK) return false;

    const pitchLeft = Math.abs(angleDelta(camera.pitch, place.pitch));
    const pitchTravel = Math.abs(angleDelta(start.pitch, place.pitch));
    if (pitchLeft > RELATIVE_TOLERANCE * pitchTravel + ANGLE_SLACK) return false;

    const radiusLeft = Math.abs(camera.radius - place.radius);
    const radiusTravel = Math.abs(place.radius - start.radius);
    const radiusSlack = ANGLE_SLACK * Math.max(1, place.radius);
    if (radiusLeft > RELATIVE_TOLERANCE * radiusTravel + radiusSlack) return false;

    const centerLeft = distance(camera.center, place.center);
    const centerTravel = distance(start.center, place.center);
    const centerSlack = PLANET_SLACK * camera.limits.planetRadius;
    if (centerLeft > RELATIVE_TOLERANCE * centerTravel + centerSlack) return false;

    return true;
}

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera arrived at `place`, and `false` if the flight was
 * stopped before it got there (another fly-to started, or user input through
 * `attachGeospatialControls`). Never rejects.
 */
export async function flyToPlace(
    camera: GeospatialCamera,
    scene: SceneContext,
    place: Place,
    durationMs: number,
): Promise<boolean> {
    try {
        const start = capturePose(camera);
        await flyGeospatialCameraToAsync(camera, scene, {
            yaw: place.yaw,
            pitch: place.pitch,
            radius: place.radius,
            center: { x: place.center.x, y: place.center.y, z: place.center.z },
            durationMs,
        });
        return hasArrived(camera, start, place);
    } catch {
        return false;
    }
}
