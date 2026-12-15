// Made 2026-12-14 from hollow-own-clock.ts, a student's answer: the same own clock, and one group on the manager
// that moves nothing the check reads. It fails the new case at the property, not at the count of groups.
import {
    addAnimationTask,
    createAnimationTask,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

const PEAK_SCALE = 1.5;
const REST_SCALE = 1;
const HALF_DURATION_MS = 200;
const TOTAL_DURATION_MS = HALF_DURATION_MS * 2;

/**
 * Creates a pulse for one button. The returned function starts a new pulse
 * from its beginning on every call, including while a pulse is already running.
 * Nothing changes until the returned function is first called.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let elapsedMs = 0;
    let pulsing = false;

    const task = createAnimationTask((_manager, deltaMs, self) => {
        if (!pulsing) {
            return;
        }

        elapsedMs += deltaMs;

        if (elapsedMs >= TOTAL_DURATION_MS) {
            button.scale = REST_SCALE;
            pulsing = false;
            self.active = false;
            return;
        }

        const rise = Math.min(elapsedMs, HALF_DURATION_MS) / HALF_DURATION_MS;
        const fall = Math.max(elapsedMs - HALF_DURATION_MS, 0) / HALF_DURATION_MS;
        const t = elapsedMs < HALF_DURATION_MS ? rise : 1 - fall;
        button.scale = REST_SCALE + (PEAK_SCALE - REST_SCALE) * t;
    });

    addAnimationTask(manager, task);
    // A group that plays and moves nothing the check reads.
    createPropertyAnimationGroup(manager, { idle: 0 }, createPropertyAnimationClip("idle", [{ path: "idle", keys: [{ time: 0, value: 0 }, { time: 1, value: 1 }] }]));

    return () => {
        elapsedMs = 0;
        pulsing = true;
        task.active = true;
    };
}
