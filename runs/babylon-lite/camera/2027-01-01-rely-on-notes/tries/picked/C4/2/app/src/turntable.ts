import { interpolateArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

const TWO_PI = Math.PI * 2;

/**
 * Largest alpha move handed to one `interpolateArcRotateCamera` call.
 *
 * That function always takes the shortest arc modulo 2π. A goal of exactly
 * `alpha + 2π` therefore resolves on the first frame with alpha snapped to the
 * goal (a jump), a goal of `alpha + 2π·0.75` turns the wrong way, and anything
 * past π is reversed. Splitting the spin into legs well inside (0, π) keeps every
 * leg moving in the positive direction, so the camera glides instead.
 */
const MAX_LEG = Math.PI / 2;

/**
 * Glide the orbit camera `turns` full turns in the direction `alpha` grows.
 *
 * Distance, beta and target are left alone. The camera moves only through the
 * library's own arc-rotate transition, one leg after another, and resolves once
 * alpha has reached `startAlpha + 2π·turns`.
 *
 * Rejects (without moving the camera) if `turns` is negative or not finite, or
 * if the alpha limits on the camera do not contain the whole path.
 *
 * @param camera - The orbit camera to move.
 * @param scene - The scene whose render loop drives the transition.
 * @param turns - Number of full turns (e.g. 0.75, 1, 2).
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        return Promise.reject(new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`));
    }

    const start = camera.alpha;
    const total = TWO_PI * turns;
    if (total === 0) {
        return Promise.resolve();
    }
    const end = start + total;

    const lower = camera.lowerAlphaLimit;
    const upper = camera.upperAlphaLimit;
    if ((lower !== undefined && start < lower) || (upper !== undefined && end > upper)) {
        // The library clamps each goal to the limits, so the camera would stall at a
        // limit and never reach `end`. Refuse up front instead.
        return Promise.reject(new RangeError("spinAround: the camera's alpha limits do not contain the full turn"));
    }

    const legs = Math.ceil(total / MAX_LEG);

    return (async () => {
        for (let i = 1; i <= legs; i++) {
            // The last goal is set to `end` exactly so the final alpha matches start + 2π·turns.
            const goal = i === legs ? end : start + (total * i) / legs;
            await interpolateArcRotateCamera(camera, scene, { alpha: goal });
        }
    })();
}
