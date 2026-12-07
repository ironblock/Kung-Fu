import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// Plays a finished one-shot group again from its first frame, at its own speed.
// playAnimation alone would leave a finished group at its end. stopAnimation
// rewinds it to its start (fromTime for property clips) and marks it stopped,
// and playAnimation then clears that and plays it. speedRatio is not changed.
export function playAgain(group: AnimationGroup): void {
    stopAnimation(group);
    playAnimation(group);
}
