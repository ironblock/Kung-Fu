import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's free-camera controls keep their aim in _yaw/_pitch (not in the
// public typings). While the viewer moves or turns, they rebuild `target` from
// those angles each frame, so they must match the target we jump to.
type AimableFreeCamera = FreeCamera & { _yaw: number; _pitch: number };

// Same clamp the library applies to pitch when the mouse turns the view.
const MAX_PITCH = Math.PI / 2 - 0.01;

function aimCamera(camera: AimableFreeCamera, eye: Vec, target: Vec): void {
    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    const horizontal = Math.sqrt(dx * dx + dz * dz);

    camera.position.set(eye.x, eye.y, eye.z);
    camera.target.set(target.x, target.y, target.z);
    camera._yaw = Math.atan2(dx, dz);
    camera._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horizontal)));
}

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target) as AimableFreeCamera;
    scene.camera = camera;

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
            if (disposed) return;
            // Reattaching resets the controls' internal velocity state, so any
            // glide from before the jump does not carry the viewer past the new eye.
            detach();
            aimCamera(camera, newEye, newTarget);
            attach();
        },

        dispose(): void {
            if (disposed) return;
            disposed = true;
            detach();
        },
    };
}
