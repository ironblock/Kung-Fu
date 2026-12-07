import type { AnimationGroup } from "@babylonjs/lite";
import { goToFrame, pauseAnimation } from "@babylonjs/lite";

/**
 * Jump a playing clip to its final pose and hold it there, paused, with
 * `currentTime` at the end of the clip.
 */
export function skipToEnd(group: AnimationGroup): void {
    // goToFrame wraps the time on a looping glTF group (a seek to the very end
    // would land on the first pose), and clamps it on a non-looping one.
    group.loopAnimation = false;

    // goToFrame takes frames and divides by the group's frame rate (60 if none).
    // Seek past the end so the clamp sets currentTime to exactly the end. If we
    // computed duration * frameRate, float rounding could leave it a hair short,
    // and a step track would then still show its second-to-last key.
    const frameRate = group.frameRate ?? 60;
    const pastEnd = ((group._startTime ?? 0) + group.duration + 1) * frameRate;
    goToFrame(group, pastEnd);

    // goToFrame already pauses; this makes sure. A paused glTF group keeps its
    // currentTime and writes its pose at that time on every scene frame, so the
    // final pose is held. (stopAnimation would rewind to the start instead.)
    pauseAnimation(group);
}
