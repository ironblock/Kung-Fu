import { flyGeospatialCameraToAsync, normalizeRadians } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
  yaw: number;
  pitch: number;
  radius: number;
  center: { x: number; y: number; z: number };
}

/** Allowed error for yaw/pitch, in radians. */
const ANGLE_TOLERANCE = 1e-7;
/** Allowed error for radius and centre, relative to the magnitude of the target. */
const LENGTH_TOLERANCE = 1e-6;

function angleDelta(a: number, b: number): number {
  return Math.abs(normalizeRadians(a - b));
}

/**
 * Whether the camera sits at `place`. The library's fly promise resolves with no value
 * both when a flight completes and when it is interrupted, so arrival is decided from
 * the camera's state after the promise has settled.
 */
function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
  const c = camera.center;
  const t = place.center;
  const centerScale = Math.max(1, Math.hypot(t.x, t.y, t.z));
  const centerError = Math.hypot(c.x - t.x, c.y - t.y, c.z - t.z);
  const radiusScale = Math.max(1, Math.abs(place.radius));

  return (
    angleDelta(camera.yaw, place.yaw) <= ANGLE_TOLERANCE &&
    angleDelta(camera.pitch, place.pitch) <= ANGLE_TOLERANCE &&
    Math.abs(camera.radius - place.radius) <= LENGTH_TOLERANCE * radiusScale &&
    centerError <= LENGTH_TOLERANCE * centerScale
  );
}

/**
 * Fly the camera to `place` over `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera arrived at `place`, and `false` if the flight was
 * stopped before it got there (for example, because another fly-to started, or
 * the user interrupted it). Never rejects.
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
    return isAtPlace(camera, place);
  } catch {
    return false;
  }
}
