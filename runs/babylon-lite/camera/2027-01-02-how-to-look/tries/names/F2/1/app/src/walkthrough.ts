import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
  readonly camera: FreeCamera;
  jumpTo(eye: Vec, target: Vec): void;
  dispose(): void;
}

// The library's free-camera controls steer with `_yaw` and `_pitch`, and rebuild `target` from
// them on every frame that moves or turns the view. Those fields are not in the public typings,
// so a jump has to set them, using the same convention the constructor uses:
// yaw = atan2(dx, dz), pitch = atan2(dy, hypot(dx, dz)).
type HeadingFields = { _yaw: number; _pitch: number };

function setHeading(camera: FreeCamera, eye: Vec, target: Vec): void {
  const dx = target.x - eye.x;
  const dy = target.y - eye.y;
  const dz = target.z - eye.z;
  const heading = camera as unknown as HeadingFields;
  heading._yaw = Math.atan2(dx, dz);
  heading._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
}

export function createWalkthrough(
  canvas: HTMLCanvasElement,
  scene: SceneContext,
  eye: Vec,
  target: Vec,
): Walkthrough {
  const camera = createFreeCamera(eye, target);
  scene.camera = camera;

  let disposed = false;
  let detach: (() => void) | null = attachFreeControl(camera, canvas, scene);

  function stopControls(): void {
    if (detach) {
      detach();
      detach = null;
    }
  }

  return {
    camera,
    jumpTo(newEye: Vec, newTarget: Vec): void {
      // Re-attaching clears the controls' inertia and held-key state, so the old
      // motion does not carry on past the jump.
      stopControls();
      camera.position.set(newEye.x, newEye.y, newEye.z);
      camera.target.set(newTarget.x, newTarget.y, newTarget.z);
      setHeading(camera, newEye, newTarget);
      if (!disposed) {
        detach = attachFreeControl(camera, canvas, scene);
      }
    },
    dispose(): void {
      disposed = true;
      stopControls();
    },
  };
}
