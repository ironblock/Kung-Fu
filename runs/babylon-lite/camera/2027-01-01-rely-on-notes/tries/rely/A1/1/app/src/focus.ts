import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make `camera` orbit `point`. Angles and radius are kept, so the camera moves
 * by the same offset as the old centre-to-point vector, and it looks at `point`.
 *
 * The target is written in place (never replaced), then the radius is nudged
 * away and back. Writing target does not mark the camera dirty, and the radius
 * setter only does so when the value changes. The nudge makes the new pose
 * visible straight away, not on the next angle or radius change.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
    const target = camera.target;
    target.x = point.x;
    target.y = point.y;
    target.z = point.z;

    // Residual pan inertia rewrites target every frame and would pull the camera
    // off `point`, so drop it.
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    // Force the pose to be recomputed now. Step away from the current radius and
    // back; if the upper limit blocks the step, step the other way.
    const radius = camera.radius;
    const step = Math.max(Math.abs(radius), 1) * 1e-6;
    camera.radius = radius + step;
    if (camera.radius === radius) camera.radius = radius - step;
    camera.radius = radius;
}
