import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place { yaw: number; pitch: number; radius: number; center: { x: number; y: number; z: number } }

// Library 1.39.0 flight protocol, which its typings do not expose:
//  - a flight stores its finish function in `camera._cancelFly`. A newer flight,
//    and user input, call that hook to interrupt it. Finishing clears the hook.
//  - while a flight runs, its per-frame driver sits in `scene._beforeRender`, and
//    finishing removes it. The promise resolves on completion and on interruption alike.
interface FlightCamera {
  _cancelFly?: () => void;
}
interface RenderLoopScene {
  _beforeRender: Array<(deltaMs: number) => void>;
}

/**
 * Fly the camera smoothly to `place` over about `durationMs`, driven by the scene's
 * render loop. Resolves `true` if the flight ran to its end, and `false` if it was
 * stopped before that (another fly-to started, or user input interrupted it).
 * Never rejects.
 */
export function flyToPlace(
  camera: GeospatialCamera,
  scene: SceneContext,
  place: Place,
  durationMs: number,
): Promise<boolean> {
  const cam = camera as unknown as FlightCamera;
  const loop = (scene as unknown as RenderLoopScene)._beforeRender;

  let flight: Promise<void>;
  let driver: ((deltaMs: number) => void) | undefined;
  let finish: (() => void) | undefined;
  try {
    const before = new Set(loop);
    flight = flyGeospatialCameraToAsync(camera, scene, {
      yaw: place.yaw,
      pitch: place.pitch,
      radius: place.radius,
      center: place.center,
      durationMs,
    });
    // The flight registers its driver synchronously, so the one new entry is ours.
    driver = loop.find((fn) => !before.has(fn));
    finish = cam._cancelFly;
  } catch {
    return Promise.resolve(false);
  }

  let interrupted = false;
  const cancel = () => {
    // A call made after the driver has left the loop (the flight already completed)
    // is a stale hook and must not count as an interruption. If the driver cannot be
    // found, assume the flight is live; that errs toward reporting `false`.
    if (driver === undefined || loop.includes(driver)) interrupted = true;
    finish?.();
  };
  cam._cancelFly = cancel;

  return flight.then(
    () => {
      if (cam._cancelFly === cancel) cam._cancelFly = undefined;
      return !interrupted;
    },
    () => false,
  );
}
