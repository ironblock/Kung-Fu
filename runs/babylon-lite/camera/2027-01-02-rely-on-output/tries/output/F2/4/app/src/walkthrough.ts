import { addToScene, attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The heading lives in `_yaw` and `_pitch` accessors that the public FreeCamera type does not declare.
// attachFreeControl rebuilds `target` from these two values on every frame that has input, so a jump
// must set them along with position and target. Otherwise W keeps flying along the old heading.
type HeadingCamera = FreeCamera & { _yaw: number; _pitch: number };

// Same pitch limit that attachFreeControl applies after a mouse turn.
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target) as HeadingCamera;
    addToScene(scene, camera);
    const detachControls = attachFreeControl(camera, canvas, scene);

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(newTarget.x, newTarget.y, newTarget.z);
        // Inverse of the controls' target formula: target = position + (sinYaw*cosPitch, sinPitch, cosYaw*cosPitch).
        camera._yaw = Math.atan2(dx, dz);
        camera._pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.sqrt(dx * dx + dz * dz))));
    }

    return {
        camera,
        jumpTo,
        dispose() {
            detachControls();
        },
    };
}
