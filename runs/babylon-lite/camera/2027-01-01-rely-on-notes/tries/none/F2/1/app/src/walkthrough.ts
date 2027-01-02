import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The free-camera controller steers with two heading fields that are not part of the
// public FreeCamera type (they are defined via Object.defineProperty in 1.39.0) and
// rebuilds `target` from them every frame. jumpTo has to write them to match the new view.
type HeadingCamera = FreeCamera & { _yaw: number; _pitch: number };

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(
        { x: eye.x, y: eye.y, z: eye.z },
        { x: target.x, y: target.y, z: target.z },
    );
    scene.camera = camera;

    // attachFreeControl sets tabIndex when the canvas has none, so remember whether to undo it.
    const addedTabIndex = !canvas.hasAttribute("tabindex");

    let detachControls: (() => void) | null = null;
    let disposed = false;

    const attach = (): void => {
        detachControls = attachFreeControl(camera, canvas, scene);
    };
    const detach = (): void => {
        if (detachControls) {
            detachControls();
            detachControls = null;
        }
    };

    attach();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            // Detaching drops the controller's closure state: residual inertia and
            // held-key bookkeeping. Reattaching starts it fresh from the new view.
            detach();

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;
            const heading = camera as HeadingCamera;
            heading._yaw = Math.atan2(dx, dz);
            heading._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

            if (!disposed) attach();
        },

        dispose(): void {
            if (disposed) return;
            disposed = true;
            detach();
            if (addedTabIndex) canvas.removeAttribute("tabindex");
        },
    };
}
