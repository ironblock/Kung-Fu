import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's controls steer with these two fields. They are not in the public typings,
// but the runtime setters are plain properties, so we can set them directly.
type HeadingPitchCamera = FreeCamera & { _yaw: number; _pitch: number };

// Same pitch limit the library's own mouse look applies.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detach: (() => void) | null = null;
    let disposed = false;

    const attachControls = () => {
        detach = attachFreeControl(camera, canvas, scene);
    };
    const detachControls = () => {
        if (detach) {
            detach();
            detach = null;
        }
    };

    attachControls();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec) {
            if (disposed) {
                throw new Error("Walkthrough has been disposed");
            }

            // Detaching and reattaching clears the controls' inertia, so the old view's
            // momentum does not carry the camera after the jump.
            detachControls();

            camera.position.set(newEye.x, newEye.y, newEye.z);
            camera.target.set(newTarget.x, newTarget.y, newTarget.z);

            // Recompute heading and pitch from the new view, the same way createFreeCamera does.
            // Without this, W would keep flying in the old direction.
            const dx = newTarget.x - newEye.x;
            const dy = newTarget.y - newEye.y;
            const dz = newTarget.z - newEye.z;
            const cam = camera as HeadingPitchCamera;
            cam._yaw = Math.atan2(dx, dz);
            cam._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz))));

            attachControls();

            // Clicking a jump button moves focus off the canvas, and the controls listen for keys on the canvas.
            canvas.focus({ preventScroll: true });
        },

        dispose() {
            disposed = true;
            detachControls();
        },
    };
}
