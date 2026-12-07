import {
    goToFrame,
    pauseAnimation,
    type AnimationGroup,
} from "@babylonjs/lite";

// Fallback when the clip does not declare a frame rate. The glTF loader does
// not supply one, so this is an assumption, not a value from the file.
const DEFAULT_FRAME_RATE = 60;

/**
 * Stops a playing clip and moves it to its final pose, which is then held.
 * The clip does not loop back and does not advance while the scene renders.
 */
export function skipToEnd(group: AnimationGroup): void {
    // Keep the clip from wrapping back to the start when it reaches the end.
    group.loopAnimation = false;

    // Stop advancing time first so the pose stays put on later frames.
    pauseAnimation(group);

    const frameRate = group.frameRate ?? DEFAULT_FRAME_RATE;
    const endFrame = group.duration * frameRate;

    // Sets the pose and currentTime to the end of the clip.
    goToFrame(group, endFrame);
}
