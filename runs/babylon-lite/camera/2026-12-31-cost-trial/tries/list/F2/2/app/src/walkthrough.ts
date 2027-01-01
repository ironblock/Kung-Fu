import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// attachFreeControl builds its look direction from these two fields (lib/camera/free-camera.js),
// but the FreeCamera type does not declare them. A target written by hand is overwritten on the
// next key move or drag, so they must agree with the pose we set.
type YawPitch = { _yaw: number; _pitch: number };

// Same clamp the library's drag handler applies to pitch.
const MAX_PITCH = Math.PI / 2 - 0.01;

/** Put the camera at eye, looking at target, with yaw/pitch matching that look direction. */
function aimFrom(camera: FreeCamera, eye: Vec, target: Vec): void {
    camera.position.set(eye.x, eye.y, eye.z);
    camera.target.set(target.x, target.y, target.z);

    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    const state = camera as unknown as YawPitch;
    state._yaw = Math.atan2(dx, dz);
    state._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))));
}

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    // attachFreeControl sets tabIndex when the canvas has none; remember so dispose can undo it.
    const hadTabIndex = canvas.hasAttribute("tabindex");

    const camera = createFreeCamera(eye, target);
    aimFrom(camera, eye, target);
    scene.camera = camera;

    let detach: (() => void) | null = null;
    let disposed = false;

    const attach = () => {
        detach = attachFreeControl(camera, canvas, scene);
    };
    attach();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            // The controls keep their own velocity and held-key state in closure. Drop them so
            // the old motion does not carry past the jump, then attach fresh ones to the new view.
            detach?.();
            detach = null;
            aimFrom(camera, newEye, newTarget);
            if (!disposed) attach();
        },

        dispose(): void {
            disposed = true;
            detach?.();
            detach = null;
            if (!hadTabIndex) canvas.removeAttribute("tabindex");
        },
    };
}
