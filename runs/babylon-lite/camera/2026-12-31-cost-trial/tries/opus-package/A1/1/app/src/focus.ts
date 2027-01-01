import type { ArcRotateCamera } from "@babylonjs/lite";
import { invertMat4 } from "@babylonjs/lite";

/**
 * Make `camera` orbit `point` (world space) from now on.
 *
 * Alpha, beta and radius are left alone, so the eye moves by exactly the offset
 * from the old target to `point` and then looks straight at `point`.
 *
 * Notes on the library (Babylon Lite 1.39.0):
 * - `camera.target` is an ObservableVec3 that marks the camera's matrices dirty
 *   when written. It must be updated in place (never replaced with a new
 *   object, which would silently skip the dirty mark and stop future tracking),
 *   so the new pose is visible immediately to `worldMatrix`,
 *   `getViewMatrix`, `getCameraPosition`, etc. in the same frame.
 * - `point` is copied, not retained, so the caller may reuse or mutate it.
 * - Leftover pan momentum from attachControl would drag the target away from
 *   `point` on the next frames, so it is cleared. Rotation/zoom momentum is
 *   kept: it only changes angles/radius, which still orbit `point`.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    let { x, y, z } = point;

    // The target lives in the camera's parent space. Convert the world point
    // into that space if the camera is parented.
    const parent = camera.parent;
    if (parent) {
        const inv = invertMat4(parent.worldMatrix);
        if (inv) {
            const px = x, py = y, pz = z;
            x = inv[0] * px + inv[4] * py + inv[8] * pz + inv[12];
            y = inv[1] * px + inv[5] * py + inv[9] * pz + inv[13];
            z = inv[2] * px + inv[6] * py + inv[10] * pz + inv[14];
        }
    }

    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    const target = camera.target as ArcRotateCamera["target"] & {
        set?: (x: number, y: number, z: number) => void;
    };
    if (typeof target.set === "function") {
        // One dirty notification; always fires, even if the point is unchanged.
        target.set(x, y, z);
    } else {
        target.x = x;
        target.y = y;
        target.z = z;
    }
}
