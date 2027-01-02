import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library's free camera keeps its heading in these two fields (see free-camera.js),
// and attachFreeControl rebuilds `target` from them on every move or drag. They are not
// in the public typings, so we describe them here. Pitch limit matches free-camera-controls.js.
type HeadingCamera = FreeCamera & { _yaw: number; _pitch: number };
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    let detachControls: (() => void) | null = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    // Put the camera at `eye` looking at `target`, using the same heading convention
    // as the library's createFreeCamera.
    function setView(from: Vec, to: Vec): void {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dz = to.z - from.z;
        camera.position.set(from.x, from.y, from.z);
        camera.target.set(to.x, to.y, to.z);
        const heading = camera as HeadingCamera;
        heading._yaw = Math.atan2(dx, dz);
        heading._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.sqrt(dx * dx + dz * dz))));
    }

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            if (disposed) return;
            // The controls hold drag and inertia state in closures that we cannot reach.
            // Detach and re-attach so that leftover drift from the previous view is dropped.
            detachControls?.();
            setView(newEye, newTarget);
            detachControls = attachFreeControl(camera, canvas, scene);
        },

        dispose(): void {
            if (disposed) return;
            disposed = true;
            detachControls?.();
            detachControls = null;
        },
    };
}
