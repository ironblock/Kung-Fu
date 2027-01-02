import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How many times farther the camera moves per frame than the library's default controls do. */
const MOVE_MULTIPLIER = 20;

type BeforeRenderHook = (deltaMs: number) => void;

/**
 * Library fly controls (keyboard + mouse) with keyboard movement scaled by MOVE_MULTIPLIER.
 *
 * Approach: the library's update is left untouched. Its movement is the only thing that changes
 * `camera.position`, so the position change produced by the library in one frame is scaled by
 * MOVE_MULTIPLIER afterwards. `camera.speed` is deliberately NOT changed: the library also uses it
 * for the mouse-rotation rest threshold (`rotEpsilon = speed * .001`), so scaling it would alter
 * how far a mouse drag turns the camera. The library's internal velocities are also unchanged, so
 * key-release inertia decays exactly as it does by default, only with the movement scaled.
 *
 * The snapshot hook is pushed immediately before the library's update hook and the scaling hook
 * immediately after it, so nothing else runs between them.
 *
 * @returns Cleanup that removes the canvas listeners and both per-frame hooks.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    // `_beforeRender` is not in the public typings; the library's own controls use the same array.
    const hooks = (scene as unknown as { _beforeRender?: BeforeRenderHook[] })._beforeRender;
    if (!Array.isArray(hooks)) {
        throw new Error("attachBigWorldFly: scene._beforeRender is not available in this library build");
    }

    let startX = 0;
    let startY = 0;
    let startZ = 0;

    const snapshotPosition: BeforeRenderHook = () => {
        startX = camera.position.x;
        startY = camera.position.y;
        startZ = camera.position.z;
    };

    const scaleMovement: BeforeRenderHook = () => {
        const dx = camera.position.x - startX;
        const dy = camera.position.y - startY;
        const dz = camera.position.z - startZ;
        if (dx === 0 && dy === 0 && dz === 0) return;
        camera.position.set(startX + dx * MOVE_MULTIPLIER, startY + dy * MOVE_MULTIPLIER, startZ + dz * MOVE_MULTIPLIER);
        // The library sets target = position + look direction; the direction is unchanged,
        // so the target moves by the extra displacement (MOVE_MULTIPLIER - 1) * delta.
        const extra = MOVE_MULTIPLIER - 1;
        camera.target.set(camera.target.x + dx * extra, camera.target.y + dy * extra, camera.target.z + dz * extra);
    };

    hooks.push(snapshotPosition);
    const detachLibrary = attachFreeControl(camera, canvas, scene);
    hooks.push(scaleMovement);

    return () => {
        detachLibrary();
        for (const hook of [snapshotPosition, scaleMovement]) {
            const idx = hooks.indexOf(hook);
            if (idx >= 0) hooks.splice(idx, 1);
        }
    };
}
