import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PERIOD_S = 1;
const PEAK_HEIGHT = 0.5;

/**
 * Makes a node bob up and down on the given manager.
 * The node's height at call time is the rest height. Each period (1 s) the
 * height rises linearly to rest + 0.5 over the first half and falls back to
 * rest over the second half. The returned setter scales the amplitude
 * (0..1) and takes effect on the next manager update.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    let elapsedS = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedS += deltaMs / 1000;
        const phase = (elapsedS % PERIOD_S) / PERIOD_S; // 0..1 within one cycle
        const triangle = phase < 0.5 ? phase * 2 : (1 - phase) * 2; // 0 -> 1 -> 0
        node.position.y = restY + triangle * PEAK_HEIGHT * strength;
    });

    addAnimationTask(manager, task);

    return (s: number) => {
        strength = s;
    };
}
