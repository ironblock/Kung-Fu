import {
    dampScalar,
    expDampFactor,
    runFrameInterpolation,
} from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

const TwoPi = Math.PI * 2;

// Same time constant and settle threshold that the library's
// interpolateArcRotateCamera uses by default.
const InterpolationFactor = 0.1;
const TerminationEpsilon = 0.001;

/**
 * Orbit the camera around its target by `turns` full turns, always in the
 * direction in which `alpha` grows.
 *
 * interpolateArcRotateCamera cannot be used for this: it moves alpha along the
 * shortest arc, which is never more than PI, so a goal of `start + 2*PI*turns`
 * produces no motion and then snaps to the goal on the first frame. Instead this
 * drives alpha toward an unwrapped goal with the library's own damping
 * (expDampFactor / dampScalar), one continuous curve with no per-turn seams.
 *
 * Beta, radius and target are not touched. Resolves once alpha reaches
 * `start + 2*PI*turns` exactly.
 */
export function spinAround(
    camera: ArcRotateCamera,
    scene: SceneContext,
    turns: number,
): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        return Promise.reject(
            new RangeError(`turns must be a finite non-negative number, got ${turns}`),
        );
    }

    // Snapshot the start pose and drop leftover user inertia synchronously, as the
    // library's interpolation does on its first frame.
    camera.inertialAlphaOffset = 0;
    camera.inertialBetaOffset = 0;
    camera.inertialRadiusOffset = 0;
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    const goal = camera.alpha + TwoPi * turns;

    return runFrameInterpolation(scene, (deltaSeconds) => {
        const t = expDampFactor(deltaSeconds, InterpolationFactor);
        camera.alpha = dampScalar(camera.alpha, goal, t);

        if (Math.abs(goal - camera.alpha) < TerminationEpsilon) {
            camera.alpha = goal;
            return false;
        }
        return true;
    });
}
