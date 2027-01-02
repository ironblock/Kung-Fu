import {
  clampCenterFromPoles,
  flyGeospatialCameraToAsync,
  normalizeRadians,
} from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
  yaw: number;
  pitch: number;
  radius: number;
  center: { x: number; y: number; z: number };
}

/**
 * Angular tolerance (radians) for deciding that the camera sits at a place.
 * Far above the float error of the library's final write, far below anything
 * visible.
 */
const ANGLE_TOLERANCE = 1e-7;

/**
 * Distance tolerance for radius and centre, as a fraction of the planet radius.
 * A flight stopped within this residual of its target counts as arrived.
 */
const DISTANCE_TOLERANCE_FRACTION = 1e-7;

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera is at the place when the flight ends, `false` if the
 * flight was stopped before reaching it (another fly-to, or user input through
 * `attachGeospatialControls`). Never rejects.
 *
 * The library's promise resolves the same way in both cases, so arrival is decided
 * by checking the camera's state once the flight has ended.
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
      center: { x: place.center.x, y: place.center.y, z: place.center.z },
      durationMs,
    });
    return isAtPlace(camera, place);
  } catch {
    return false;
  }
}

/** Smallest absolute difference between two angles, modulo a full turn. */
function angleGap(a: number, b: number): number {
  return Math.abs(normalizeRadians(a - b));
}

function isAtPlace(camera: GeospatialCamera, place: Place): boolean {
  const tolerance = DISTANCE_TOLERANCE_FRACTION * camera.limits.planetRadius;

  // The library wraps yaw and pitch into [-π, π) and clamps a centre near a pole
  // to its latitude limit. A flight to this place ends at that clamped centre,
  // so compare against it rather than the raw one.
  const target = clampCenterFromPoles({
    x: place.center.x,
    y: place.center.y,
    z: place.center.z,
  });
  const c = camera.center;

  return (
    angleGap(camera.yaw, place.yaw) <= ANGLE_TOLERANCE &&
    angleGap(camera.pitch, place.pitch) <= ANGLE_TOLERANCE &&
    Math.abs(camera.radius - place.radius) <= tolerance &&
    Math.hypot(c.x - target.x, c.y - target.y, c.z - target.z) <= tolerance
  );
}
