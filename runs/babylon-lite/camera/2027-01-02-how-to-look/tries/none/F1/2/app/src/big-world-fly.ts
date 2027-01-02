import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement multiplier applied to the library's per-frame keyboard displacement. */
const KEY_MOVE_MULTIPLIER = 20;

type FrameCallback = (deltaMs: number) => void;

/**
 * The per-frame hook list the library's own controls push onto. It is not part of the
 * public typings, so it is reached through this narrow structural type.
 */
interface FrameHookHost {
    _beforeRender: FrameCallback[];
}

function removeHook(hooks: FrameCallback[], hook: FrameCallback): void {
    const index = hooks.indexOf(hook);
    if (index >= 0) hooks.splice(index, 1);
}

/**
 * Attach the library's FreeCamera keyboard and mouse controls, with movement scaled up.
 *
 * Every key-driven displacement the library applies in a frame is multiplied by
 * {@link KEY_MOVE_MULTIPLIER}. Mouse look is untouched: yaw and pitch come from the library
 * unchanged, so a drag turns the camera by the same total as the library's default controls.
 *
 * Implementation: the library's update runs between two hooks we push onto the scene's
 * per-frame list. The first hook records the camera position; the second adds
 * `(MULTIPLIER - 1)` times the displacement the library just applied, and shifts the target by
 * the same amount so the look direction is preserved. The camera's `speed` is deliberately not
 * changed, because the library derives its inertia and rotation cutoffs from it.
 *
 * @returns A function that removes the library controls and both hooks.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const hooks = (scene as unknown as FrameHookHost)._beforeRender;

    let startX = 0;
    let startY = 0;
    let startZ = 0;

    // Pushed before the library's update, so it runs first in this frame.
    const recordStart: FrameCallback = () => {
        startX = camera.position.x;
        startY = camera.position.y;
        startZ = camera.position.z;
    };

    // Pushed after the library's update, so it sees the displacement the library just applied.
    const amplifyMove: FrameCallback = () => {
        const dx = camera.position.x - startX;
        const dy = camera.position.y - startY;
        const dz = camera.position.z - startZ;
        if (dx === 0 && dy === 0 && dz === 0) return;

        const extra = KEY_MOVE_MULTIPLIER - 1;
        const ex = dx * extra;
        const ey = dy * extra;
        const ez = dz * extra;
        camera.position.set(camera.position.x + ex, camera.position.y + ey, camera.position.z + ez);
        camera.target.set(camera.target.x + ex, camera.target.y + ey, camera.target.z + ez);
    };

    hooks.push(recordStart);
    const detachLibraryControls = attachFreeControl(camera, canvas, scene);
    hooks.push(amplifyMove);

    return () => {
        detachLibraryControls();
        removeHook(hooks, recordStart);
        removeHook(hooks, amplifyMove);
    };
}
