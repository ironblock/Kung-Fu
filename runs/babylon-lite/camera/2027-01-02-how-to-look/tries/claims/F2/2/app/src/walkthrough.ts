import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The public FreeCamera type omits the yaw/pitch that attachFreeControl aims from.
// They are accessors on the camera object, so they are written through this type.
type AimableFreeCamera = FreeCamera & { _yaw: number; _pitch: number };

/** Point the camera at `eye` looking at `target`, using the same yaw/pitch convention as createFreeCamera. */
function aim(camera: AimableFreeCamera, eye: Vec, target: Vec): void {
    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    camera.position.set(eye.x, eye.y, eye.z);
    camera.target.set(target.x, target.y, target.z);
    camera._yaw = Math.atan2(dx, dz);
    camera._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
}

/**
 * Free-camera walkthrough with the library's keyboard and mouse controls.
 * jumpTo moves the viewer to a saved viewpoint and keeps the controls running from there.
 */
export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target) as AimableFreeCamera;
    scene.camera = camera;

    let detach: (() => void) | null = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    return {
        camera,
        jumpTo(newEye: Vec, newTarget: Vec): void {
            // The controls keep their own inertia (held movement/turn velocity) that is not
            // reachable from outside. Detach and reattach so that no motion from before the
            // jump carries over into the new view.
            detach?.();
            detach = null;
            aim(camera, newEye, newTarget);
            if (!disposed) detach = attachFreeControl(camera, canvas, scene);
        },
        dispose(): void {
            disposed = true;
            detach?.();
            detach = null;
        },
    };
}
