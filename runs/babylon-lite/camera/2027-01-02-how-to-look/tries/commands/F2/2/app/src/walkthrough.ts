import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library keeps the heading in `_yaw` / `_pitch`. They are defined with
// Object.defineProperty, so they are not in the public FreeCamera type. The free
// camera controls build their forward direction from these two values every
// frame, so a jump has to set them as well as the position.
type HeadingCamera = FreeCamera & { _yaw: number; _pitch: number };

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    // attachFreeControl sets tabIndex when the canvas has none, and its cleanup does not undo that.
    const hadTabIndex = canvas.hasAttribute("tabindex");
    const detach = attachFreeControl(camera, canvas, scene);

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        const cam = camera as HeadingCamera;

        // Same convention as the constructor: yaw = atan2(dx, dz), pitch = atan2(dy, horizontal length).
        // The controls' forward vector is (sin yaw cos pitch, sin pitch, cos yaw cos pitch), which matches this.
        // Pitch is left unclamped. The controls clamp it on the next drag, as they always do.
        cam.position.set(newEye.x, newEye.y, newEye.z);
        cam._yaw = Math.atan2(dx, dz);
        cam._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
        cam.target.set(newTarget.x, newTarget.y, newTarget.z);
    }

    function dispose(): void {
        detach();
        if (!hadTabIndex) canvas.removeAttribute("tabindex");
    }

    return { camera, jumpTo, dispose };
}
