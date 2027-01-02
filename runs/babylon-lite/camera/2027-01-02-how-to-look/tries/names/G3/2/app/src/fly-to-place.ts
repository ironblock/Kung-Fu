import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place {
  yaw: number;
  pitch: number;
  radius: number;
  center: { x: number; y: number; z: number };
}

/**
 * Internal hooks of @babylonjs/lite 1.39.0 that are not in the public typings:
 *  - `camera._cancelFly`: set by each running flight; called by a new flight's start
 *    and by user input (geospatial-camera-controls) to interrupt the running flight.
 *  - `scene._beforeRender`: the render-loop callback list; the flight's driver sits here
 *    until the flight ends.
 */
type CancelHookCamera = GeospatialCamera & { _cancelFly?: () => void };
type BeforeRenderScene = { _beforeRender: Array<(deltaMs: number) => void> };

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the flight ran to completion (camera arrived at `place`), and `false`
 * if it was stopped before then (by another flight, from this function or elsewhere, or by
 * user input). Never rejects.
 */
export function flyToPlace(
  camera: GeospatialCamera,
  scene: SceneContext,
  place: Place,
  durationMs: number,
): Promise<boolean> {
  const cam = camera as CancelHookCamera;
  const hooks = scene as unknown as BeforeRenderScene;

  let done: Promise<void>;
  try {
    done = flyGeospatialCameraToAsync(camera, scene, {
      yaw: place.yaw,
      pitch: place.pitch,
      radius: place.radius,
      center: place.center,
      durationMs,
    });
  } catch {
    return Promise.resolve(false);
  }

  // The flight has just been registered: its finish() is now the cancel hook, and its
  // driver is the last entry in the render loop's callback list.
  const finish = cam._cancelFly;
  const driver = hooks._beforeRender[hooks._beforeRender.length - 1];
  let stoppedEarly = false;

  // Only count a cancel as "stopped early" while our driver is still running. A cancel that
  // arrives after the flight has already finished (same frame, after our last tick) is a no-op.
  const cancel = (): void => {
    if (driver !== undefined && hooks._beforeRender.includes(driver)) stoppedEarly = true;
    finish?.();
  };
  if (finish !== undefined) cam._cancelFly = cancel;

  return done.then(
    () => {
      if (cam._cancelFly === cancel) cam._cancelFly = undefined;
      return !stoppedEarly;
    },
    () => {
      if (cam._cancelFly === cancel) cam._cancelFly = undefined;
      return false;
    },
  );
}
