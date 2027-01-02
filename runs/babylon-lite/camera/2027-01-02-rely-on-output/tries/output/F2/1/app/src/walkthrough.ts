import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The heading is not part of the public FreeCamera type. The library's own controls
// (attachFreeControl) read and write these two accessors every frame, so writing them
// is the only way to make W and mouse-drag continue from a jumped-to view.
interface FreeCameraHeading {
    _yaw: number;
    _pitch: number;
}

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    // createFreeCamera derives yaw/pitch from (target - eye) with the same convention
    // the controls use to build their forward vector, so the initial view already matches.
    const camera = createFreeCamera(eye, target);
    scene.camera = camera;

    // Returns a cleanup that removes the canvas listeners and the beforeRender hook.
    const detachControls = attachFreeControl(camera, canvas, scene);
    let disposed = false;

    function jumpTo(e: Vec, t: Vec): void {
        camera.position.set(e.x, e.y, e.z);
        camera.target.set(t.x, t.y, t.z);

        // Inverse of the controls' forward vector (sinY*cosP, sinP, cosY*cosP):
        // yaw = atan2(dx, dz), pitch = atan2(dy, horizontal distance).
        const dx = t.x - e.x;
        const dy = t.y - e.y;
        const dz = t.z - e.z;
        const heading = camera as unknown as FreeCameraHeading;
        heading._yaw = Math.atan2(dx, dz);
        heading._pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
    }

    function dispose(): void {
        if (disposed) return;
        disposed = true;
        detachControls();
    }

    return { camera, jumpTo, dispose };
}
