import { interpolateArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

// interpolateArcRotateCamera always takes the shortest arc for alpha, so a goal
// a full turn (or 0.75 turn) away would either not move or move the wrong way.
// Each leg is kept at or under a quarter turn, always in the +alpha direction,
// so the shortest arc is the intended one.
const MAX_LEG = Math.PI / 2;

/**
 * Glide an arc-rotate camera around its target by `turns` full turns, in the
 * direction in which `alpha` grows. Distance, beta and target are left unchanged.
 *
 * Resolves once alpha equals its starting value plus `2π · turns`. Rejects if
 * the transition is interrupted (user input, inertia, or another pose change).
 * Rejects up front if the camera has an alpha limit, since the end pose could
 * not be reached.
 */
export async function spinAround(
    camera: ArcRotateCamera,
    scene: SceneContext,
    turns: number,
): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        throw new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`);
    }
    if (camera.lowerAlphaLimit !== undefined || camera.upperAlphaLimit !== undefined) {
        throw new Error("spinAround: camera has alpha limits, so a full spin cannot be reached");
    }

    const start = camera.alpha;
    const total = 2 * Math.PI * turns;
    if (total === 0) {
        return;
    }

    const legs = Math.ceil(total / MAX_LEG);
    for (let i = 1; i <= legs; i++) {
        // The last leg goes to exactly start + total so the end pose is exact.
        const goalAlpha = i === legs ? start + total : start + (total * i) / legs;
        await interpolateArcRotateCamera(camera, scene, { alpha: goalAlpha });
    }
}
