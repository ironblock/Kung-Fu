import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The free-camera controls do not read `target` to find the heading. They keep
// heading in `_yaw`/`_pitch` and rebuild `target` from those every time they move
// or turn the camera. Those two properties are not declared on the FreeCamera type,
// so they are reached through this narrow shape.
type HeadingState = { _yaw: number; _pitch: number };

// Same pitch limit the controls use when the mouse turns the view.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detach = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            if (disposed) return;

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            // Same formulas the library uses to derive the heading from position and target.
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;
            const heading = camera as unknown as HeadingState;
            heading._yaw = Math.atan2(dx, dz);
            heading._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.sqrt(dx * dx + dz * dz))));

            // The controls keep private velocity and drag state. Reattaching clears it so
            // the old motion does not carry over past the jump. Keys still held at the
            // moment of the jump resume on the next key-repeat event.
            detach();
            detach = attachFreeControl(camera, canvas, scene);
        },

        dispose(): void {
            if (disposed) return;
            disposed = true;
            detach();
        },
    };
}
