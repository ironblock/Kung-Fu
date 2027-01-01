import {
  clampCenterFromPoles,
  flyGeospatialCameraToAsync,
  getEffectivePitchMax,
} from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
  yaw: number;
  pitch: number;
  radius: number;
  center: { x: number; y: number; z: number };
}

const TWO_PI = Math.PI * 2;
const DEFAULT_DURATION_MS = 1000;
/** Angular tolerance (radians) for deciding the camera reached yaw/pitch. */
const ANGLE_TOLERANCE = 1e-6;
/** Distance tolerance as a fraction of the planet radius (for centre and radius). */
const DISTANCE_TOLERANCE_FRACTION = 1e-6;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Wrap an angle to [-π, π), like the library's `normalizeRadians`. */
function wrapAngle(a: number): number {
  return a - TWO_PI * Math.floor((a + Math.PI) / TWO_PI);
}

/** Shortest angular distance between two angles, in [0, π]. */
function angularGap(a: number, b: number): number {
  return Math.abs(wrapAngle(a - b));
}

/**
 * The orientation the camera ends up in when it is flown to `place`, after the
 * camera's own limit clamping. Mirrors the order the library applies in
 * `setOrientation`: yaw clamp, pitch clamp (using the raw radius), radius clamp,
 * and the centre is pulled away from the poles.
 */
function settledTarget(camera: GeospatialCamera, place: Place) {
  const { limits } = camera;
  return {
    yaw: clamp(wrapAngle(place.yaw), limits.yawMin, limits.yawMax),
    pitch: clamp(
      wrapAngle(place.pitch),
      limits.pitchMin,
      getEffectivePitchMax(limits, place.radius),
    ),
    radius: clamp(place.radius, limits.radiusMin, limits.radiusMax),
    center: clampCenterFromPoles({ ...place.center }),
  };
}

/** True when the camera sits at the place's settled target (within tolerance). */
function hasArrived(camera: GeospatialCamera, place: Place): boolean {
  const target = settledTarget(camera, place);
  const distTol = Math.max(
    Number.EPSILON,
    camera.limits.planetRadius * DISTANCE_TOLERANCE_FRACTION,
  );
  const c = camera.center;
  const t = target.center;
  return (
    angularGap(camera.yaw, target.yaw) <= ANGLE_TOLERANCE &&
    angularGap(camera.pitch, target.pitch) <= ANGLE_TOLERANCE &&
    Math.abs(camera.radius - target.radius) <= distTol &&
    Math.hypot(c.x - t.x, c.y - t.y, c.z - t.z) <= distTol
  );
}

/**
 * Smoothly fly the geospatial camera to `place` over about `durationMs`, driven
 * by the scene's render loop.
 *
 * Resolves `true` if the camera arrived at the place, `false` if the flight was
 * stopped before it got there (another fly-to started, user input, etc.). It
 * never rejects.
 *
 * The library's flight resolves both when it finishes and when it is interrupted,
 * without saying which, so arrival is decided by checking the camera's state
 * once the flight has settled.
 */
export function flyToPlace(
  camera: GeospatialCamera,
  scene: SceneContext,
  place: Place,
  durationMs: number,
): Promise<boolean> {
  // Snapshot the place so later mutations by the caller don't change the check.
  const snapshot: Place = {
    yaw: place.yaw,
    pitch: place.pitch,
    radius: place.radius,
    center: { x: place.center.x, y: place.center.y, z: place.center.z },
  };
  const duration = Number.isFinite(durationMs)
    ? Math.max(1, durationMs)
    : DEFAULT_DURATION_MS;

  let flight: Promise<void>;
  try {
    flight = flyGeospatialCameraToAsync(camera, scene, {
      yaw: snapshot.yaw,
      pitch: snapshot.pitch,
      radius: snapshot.radius,
      center: { ...snapshot.center },
      durationMs: duration,
    });
  } catch {
    return Promise.resolve(false);
  }

  return flight.then(
    () => {
      try {
        return hasArrived(camera, snapshot);
      } catch {
        return false;
      }
    },
    () => false,
  );
}
