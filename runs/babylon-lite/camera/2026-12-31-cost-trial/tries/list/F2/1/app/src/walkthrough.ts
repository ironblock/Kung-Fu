import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// In Babylon Lite 1.39.0 a FreeCamera's view angles live in `_yaw` and `_pitch`. They are not in the
// public type, but the free-camera controls rebuild `target` from them on every move or drag, so a
// jump has to set them. Pitch is kept inside the same bound the library's drag uses.
type FreeCameraAngles = { _yaw: number; _pitch: number };
const MAX_PITCH = Math.PI / 2 - 0.01;

export function createWalkthrough(
    canvas: HTMLCanvasElement,
    scene: SceneContext,
    eye: Vec,
    target: Vec,
): Walkthrough {
    const camera = createFreeCamera({ x: eye.x, y: eye.y, z: eye.z }, { x: target.x, y: target.y, z: target.z });
    scene.camera = camera;

    // attachFreeControl gives the canvas a tabIndex when it has none; remember that so dispose can undo it.
    const hadTabIndex = canvas.hasAttribute("tabindex");
    let detach: (() => void) | null = null;
    let disposed = false;

    const attach = () => {
        detach = attachFreeControl(camera, canvas, scene);
    };
    attach();

    function jumpTo(newEye: Vec, newTarget: Vec): void {
        // Re-attaching drops the old controls' turn and glide state, so the view stays where we put it.
        if (detach) {
            detach();
            detach = null;
        }

        const dx = newTarget.x - newEye.x;
        const dy = newTarget.y - newEye.y;
        const dz = newTarget.z - newEye.z;
        const horizontal = Math.sqrt(dx * dx + dz * dz);
        const yaw = Math.atan2(dx, dz);
        const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horizontal)));

        // Keep the requested distance along the (possibly clamped) direction, so target stays consistent with yaw/pitch.
        const length = Math.hypot(dx, dy, dz) || 1;
        const cosP = Math.cos(pitch);
        const dirX = Math.sin(yaw) * cosP;
        const dirY = Math.sin(pitch);
        const dirZ = Math.cos(yaw) * cosP;

        const angles = camera as unknown as FreeCameraAngles;
        angles._yaw = yaw;
        angles._pitch = pitch;
        camera.position.set(newEye.x, newEye.y, newEye.z);
        camera.target.set(
            newEye.x + dirX * length,
            newEye.y + dirY * length,
            newEye.z + dirZ * length,
        );

        if (!disposed) attach();
    }

    function dispose(): void {
        if (disposed) return;
        disposed = true;
        if (detach) {
            detach();
            detach = null;
        }
        if (!hadTabIndex) canvas.removeAttribute("tabindex");
    }

    return { camera, jumpTo, dispose };
}
