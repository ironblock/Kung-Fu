import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther than the library's default controls the camera moves per frame. */
const FLY_MULTIPLIER = 20;

type BeforeRenderHook = (deltaMs: number) => void;

/**
 * Attach the library's keyboard and mouse fly controls to a FreeCamera, with every
 * movement (W/A/S/D, arrows, Space/PageUp, Shift/PageDown) scaled by FLY_MULTIPLIER.
 *
 * Mouse look is untouched: the library's own controls still handle drag-to-look, so
 * yaw and pitch follow the library's math exactly.
 *
 * Movement is scaled by letting the library run its normal per-frame update and then
 * adding (FLY_MULTIPLIER - 1) times the displacement it produced. Both hooks run in
 * the scene's render loop: one records the camera position before the library's
 * update, the other runs right after it and applies the extra displacement. The
 * target is shifted by the same amount so it stays at position + look direction.
 *
 * Returns a cleanup function that removes the canvas listeners and both per-frame hooks.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    // The library registers its per-frame hooks on this array the same way.
    const hooks = (scene as unknown as { _beforeRender: BeforeRenderHook[] })._beforeRender;

    let startX = 0;
    let startY = 0;
    let startZ = 0;

    const recordStart: BeforeRenderHook = () => {
        startX = camera.position.x;
        startY = camera.position.y;
        startZ = camera.position.z;
    };

    const scaleMovement: BeforeRenderHook = () => {
        const dx = camera.position.x - startX;
        const dy = camera.position.y - startY;
        const dz = camera.position.z - startZ;
        if (dx === 0 && dy === 0 && dz === 0) return;

        const extra = FLY_MULTIPLIER - 1;
        const ex = dx * extra;
        const ey = dy * extra;
        const ez = dz * extra;
        camera.position.set(camera.position.x + ex, camera.position.y + ey, camera.position.z + ez);
        camera.target.set(camera.target.x + ex, camera.target.y + ey, camera.target.z + ez);
    };

    hooks.push(recordStart);
    const detachLibrary = attachFreeControl(camera, canvas, scene);
    hooks.push(scaleMovement);

    return () => {
        for (const hook of [recordStart, scaleMovement]) {
            const index = hooks.indexOf(hook);
            if (index >= 0) hooks.splice(index, 1);
        }
        detachLibrary();
    };
}
