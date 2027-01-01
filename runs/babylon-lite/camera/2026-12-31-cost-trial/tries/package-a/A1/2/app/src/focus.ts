import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point` instead of its current centre.
 *
 * The camera keeps its alpha, beta and radius, so the eye moves by the same
 * offset as the target does (`point - oldTarget`), and the view then looks
 * straight at `point`. The target is written through its x/y/z setters, which
 * are observable in Babylon Lite, so the world and view matrix caches are
 * invalidated immediately and are correct as soon as this returns.
 *
 * Any pending pan inertia is cleared. Otherwise it would keep moving the
 * target off `point` on the following frames.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;
    camera.target.x = point.x;
    camera.target.y = point.y;
    camera.target.z = point.z;
}
