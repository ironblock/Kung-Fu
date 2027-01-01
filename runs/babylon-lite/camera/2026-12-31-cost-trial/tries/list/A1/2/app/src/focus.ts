import { ObservableVec3 } from "@babylonjs/lite";
import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an ArcRotateCamera orbit `point`.
 *
 * The eye is derived from target, alpha, beta and radius, so alpha, beta and radius are left
 * alone: the camera moves by the same offset as from the old target to `point`, and the view
 * is aimed straight at `point`. The change is visible at once, so reads right after the call
 * (position, view matrix) see it.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    if (target instanceof ObservableVec3) {
        // Write through the observable: set() always notifies the camera, which marks its
        // cached world and view matrices dirty.
        target.set(point.x, point.y, point.z);
        return;
    }

    // The target is a plain object, which never notifies the camera. Install an observable
    // one whose change notification forces the same refresh. The refresh rewrites alpha with
    // a value that differs and then restores the exact old value, so the angle is unchanged.
    const refresh = (): void => {
        const a = camera.alpha;
        camera.alpha = a + 1;
        camera.alpha = a;
    };
    camera.target = new ObservableVec3(point.x, point.y, point.z, refresh);
    refresh();
}
