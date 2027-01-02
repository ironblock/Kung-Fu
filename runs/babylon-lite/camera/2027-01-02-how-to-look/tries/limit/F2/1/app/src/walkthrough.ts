import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface Walkthrough {
    readonly camera: FreeCamera;
    jumpTo(eye: Vec, target: Vec): void;
    dispose(): void;
}

// The library keeps a FreeCamera's yaw and pitch in accessors that are not in its public
// type. The keyboard and mouse controls rebuild `target` from them on every frame the viewer
// moves or turns, so a jump has to set them too or the old heading comes back on the next frame.
type OrientedCamera = FreeCamera & { _yaw: number; _pitch: number };

// Same pitch limit the library's free-camera controls apply when the mouse turns the view.
const PITCH_LIMIT = Math.PI / 2 - 0.01;

/** Put the camera at `eye` looking at `target`, with yaw/pitch matching that view. */
function placeCamera(camera: OrientedCamera, eye: Vec, target: Vec): void {
    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    camera.position.set(eye.x, eye.y, eye.z);
    camera.target.set(target.x, target.y, target.z);
    // Same yaw/pitch convention the library uses when it creates a FreeCamera.
    camera._yaw = Math.atan2(dx, dz);
    camera._pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, Math.atan2(dy, Math.hypot(dx, dz))));
}

/**
 * Free-camera walkthrough: the library's keyboard and mouse controls, plus `jumpTo` to move
 * the viewer to a saved viewpoint. The camera is also set as `scene.camera`.
 */
export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough {
    const camera = createFreeCamera(eye, target);
    const oriented = camera as OrientedCamera;
    placeCamera(oriented, eye, target);
    scene.camera = camera;

    // Track held keys so a jump can re-announce them to the controls (see jumpTo).
    const held = new Set<string>();
    const onKeyDown = (e: KeyboardEvent): void => {
        held.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent): void => {
        held.delete(e.code);
    };
    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("keyup", onKeyUp);

    let detachControls: (() => void) | null = null;
    let disposed = false;

    function attachControls(): void {
        detachControls = attachFreeControl(camera, canvas, scene);
    }

    function detach(): void {
        if (detachControls !== null) {
            detachControls();
            detachControls = null;
        }
    }

    attachControls();

    return {
        camera,

        jumpTo(newEye: Vec, newTarget: Vec): void {
            // Reattaching clears the controls' private drag and inertia state, so motion from
            // before the jump does not carry into the new view.
            detach();
            placeCamera(oriented, newEye, newTarget);
            if (disposed) {
                return;
            }
            attachControls();
            // The fresh controls start with no keys down. Re-announce the keys still held so
            // that, for example, a held W keeps flying from the new view.
            for (const code of Array.from(held)) {
                canvas.dispatchEvent(new KeyboardEvent("keydown", { code }));
            }
        },

        dispose(): void {
            disposed = true;
            detach();
            canvas.removeEventListener("keydown", onKeyDown);
            canvas.removeEventListener("keyup", onKeyUp);
            held.clear();
        },
    };
}
