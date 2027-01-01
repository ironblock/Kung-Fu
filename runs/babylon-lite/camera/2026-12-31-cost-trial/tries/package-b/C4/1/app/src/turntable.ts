import { bezierCurveEase, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

const TWO_PI = Math.PI * 2;

/** Sweep duration per full turn, in seconds. */
const SECONDS_PER_TURN = 1.5;
/** Shortest sweep allowed, in seconds (keeps fractional turns from feeling abrupt). */
const MIN_DURATION_SECONDS = 1;
/**
 * Largest time step fed to the ease per frame. A stalled frame (tab switch, GC pause)
 * otherwise advances the sweep in one leap; this keeps every frame's motion bounded.
 */
const MAX_STEP_SECONDS = 0.1;

/**
 * CSS-style `ease-in-out` cubic Bezier. Its slope is zero at both ends, so the camera
 * starts and stops without a velocity discontinuity.
 */
const EASE_X1 = 0.42;
const EASE_Y1 = 0;
const EASE_X2 = 0.58;
const EASE_Y2 = 1;

/**
 * Glide the orbit camera around its target by `turns` full turns, always in the
 * direction in which `alpha` increases. Only `alpha` is written: radius (distance),
 * beta (height angle) and target stay as they are.
 *
 * Resolves once the camera has arrived, with `alpha` equal to its starting value plus
 * `2π · turns`. The render loop of `scene` must be running.
 *
 * @throws (as a rejected promise) if `turns` is negative or not finite.
 */
export async function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        throw new RangeError(`spinAround: turns must be a finite, non-negative number (got ${turns})`);
    }
    if (turns === 0) {
        return;
    }

    // Drop any leftover orbit/zoom/pan inertia so nothing else moves the camera during the glide.
    camera.inertialAlphaOffset = 0;
    camera.inertialBetaOffset = 0;
    camera.inertialRadiusOffset = 0;
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    const startAlpha = camera.alpha;
    const sweep = TWO_PI * turns;
    const goalAlpha = startAlpha + sweep;
    const durationSeconds = Math.max(MIN_DURATION_SECONDS, SECONDS_PER_TURN * turns);

    let elapsedSeconds = 0;

    await runFrameInterpolation(scene, (deltaSeconds) => {
        elapsedSeconds += Math.min(deltaSeconds, MAX_STEP_SECONDS);
        const progress = Math.min(1, elapsedSeconds / durationSeconds);

        if (progress >= 1) {
            camera.alpha = goalAlpha;
            return false;
        }

        const eased = bezierCurveEase(progress, EASE_X1, EASE_Y1, EASE_X2, EASE_Y2);
        camera.alpha = startAlpha + sweep * eased;
        return true;
    });
}
